export const checkout = `// Free delivery on orders of ₹500 or more
function deliveryFee(total) {
  return total >= 500 ? 0 : 40;
}

function checkout(items) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.qty, 0
  );

  const shipping = deliveryFee(subtotal);
  return subtotal + shipping;
}`;
export const examples = [
  { name: "checkout.js", lang: "JavaScript", code: checkout },
  {
    name: "search.py",
    lang: "Python",
    code: `def binary_search(values, target):
    low, high = 0, len(values) - 1
    while low <= high:
        mid = (low + high) // 2
        if values[mid] == target:
            return mid
        if values[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
  },
  {
    name: "cache.ts",
    lang: "TypeScript",
    code: `function createCache<T>(limit: number) {
  const data = new Map<string, T>();
  return (key: string, value: T) => {
    data.delete(key);
    data.set(key, value);
    if (data.size > limit) {
      const first = data.keys().next();
      if (!first.done) data.delete(first.value);
    }
    return data.size;
  };
}`,
  },
];
export const modes = [
  "College viva",
  "Technical interview",
  "Deep code review",
];
export const descriptions = [
  "Explain the logic behind your code",
  "Practice interview-style questions",
  "Explore trade-offs and edge cases",
];
export const languages = {
  JavaScript: "js",
  TypeScript: "ts",
  Python: "py",
  Java: "java",
  "C++": "cpp",
  C: "c",
  Go: "go",
  Rust: "rs",
  PHP: "php",
  SQL: "sql",
  Other: "txt",
};
export function languageOf(file) {
  const ext = file.split(".").at(-1).toLowerCase();
  return (
    {
      jsx: "JavaScript",
      mjs: "JavaScript",
      cjs: "JavaScript",
      tsx: "TypeScript",
      h: "C",
      hpp: "C++",
    }[ext] ||
    Object.keys(languages).find((k) => languages[k] === ext) ||
    "Other"
  );
}
