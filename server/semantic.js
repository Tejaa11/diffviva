import { Tokenizer } from "@huggingface/tokenizers";
import * as ort from "onnxruntime-web/wasm";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

let loading;
async function load() {
  const root = join(process.cwd(), "model");
  const json = async (file) =>
    JSON.parse(await readFile(join(root, file), "utf8"));
  const tokenizer = new Tokenizer(
    await json("tokenizer.json"),
    await json("tokenizer_config.json"),
  );
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = await readFile(
    join(
      process.cwd(),
      "node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm",
    ),
  );
  const model = await ort.InferenceSession.create(
    await readFile(join(root, "model.onnx")),
    { executionProviders: ["wasm"] },
  );
  return { model, tokenizer };
}
// One batched inference. Pool non-padding tokens and normalise for cosine similarity.
export async function vectors(texts) {
  const { model, tokenizer } = await (loading ??= load().catch((err) => {
    loading = null;
    throw err;
  }));
  const rows = texts.map((t) => tokenizer.encode(t).ids.slice(0, 128));
  const width = Math.max(...rows.map((a) => a.length)),
    size = rows.length * width;
  const ids = new BigInt64Array(size),
    mask = new BigInt64Array(size);
  rows.forEach((row, i) =>
    row.forEach((v, j) => {
      ids[i * width + j] = BigInt(v);
      mask[i * width + j] = 1n;
    }),
  );
  const tensor = (data) => new ort.Tensor("int64", data, [rows.length, width]);
  const { last_hidden_state: out } = await model.run({
    input_ids: tensor(ids),
    attention_mask: tensor(mask),
    token_type_ids: tensor(new BigInt64Array(size)),
  });
  const dim = out.dims[2];
  return rows.map((row, i) => {
    const v = new Float32Array(dim);
    for (let j = 0; j < row.length; j++)
      for (let k = 0; k < dim; k++) v[k] += out.data[(i * width + j) * dim + k];
    const norm = Math.hypot(...v) || 1;
    return v.map((n) => n / norm);
  });
}
export async function compare(answer, targets) {
  const [v, ...others] = await vectors([answer, ...targets]);
  return others.map((b) => b.reduce((total, x, i) => total + x * v[i], 0));
}
