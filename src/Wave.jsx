import React, { useEffect, useRef } from "react";
// A ribbon of phase-shifted curves with a second, finer field of light points.
export default function Wave() {
  const ref = useRef();
  useEffect(() => {
    const canvas = ref.current;
    function draw() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      const d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = w * d;
      canvas.height = h * d;
      const c = canvas.getContext("2d");
      c.scale((w * d) / 860, (h * d) / 245);
      const grad = c.createLinearGradient(0, 150, 860, 90);
      for (const [x, v] of [
        [0, "#7445ff00"],
        [0.2, "#9862ff77"],
        [0.38, "#a76aff"],
        [0.55, "#f367cf"],
        [0.71, "#ff786b"],
        [0.82, "#ffb479"],
        [1, "#ff797500"],
      ])
        grad.addColorStop(x, v);
      function y(x, t) {
        return (
          141 +
          45 * (t - 0.5) +
          Math.sin(x * 0.014 + 3.9 * t - 1.25) * 15 -
          35 * Math.exp(-(((x - 244 - 135 * t) / 98) ** 2)) +
          37 * Math.exp(-(((x - 450 - 125 * t) / 132) ** 2)) -
          115 * Math.exp(-(((x - 613 - 134 * t) / 116) ** 2))
        );
      }
      c.globalCompositeOperation = "lighter";
      for (let j = 0; j < 54; j++) {
        const t = j / 53;
        c.lineWidth = 0.7;
        c.strokeStyle = grad;
        c.globalAlpha = 0.22 + 0.42 * Math.cos(t * 5) ** 6;
        c.beginPath();
        for (let x = 0; x < 863; x += 2) c.lineTo(x, y(x, t));
        c.stroke();
      }
      let seed = 37;
      function rnd() {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      }
      c.fillStyle = grad;
      for (let i = 0; i < 2100; i++) {
        const x = rnd() * 860,
          t = rnd(),
          b = y(x, t) + (rnd() - 0.48) * rnd() * 150;
        c.globalAlpha = rnd() * 0.85;
        const s = rnd() * 1.25 + 0.25;
        c.fillRect(x, b, s, s);
      }
      for (let i = 0; i < 24; i++) {
        const x = rnd() * 720 + 100,
          b = y(x, rnd()) + rnd() * 105 - 53;
        const size = i % 4 === 0 ? 3.8 : 1.3;
        c.globalAlpha = 0.95;
        c.beginPath();
        for (let j = 0; j < 8; j++) {
          const r = j % 2 ? size * 0.27 : size;
          c.lineTo(
            x + Math.cos((j * Math.PI) / 4) * r,
            b + Math.sin((j * Math.PI) / 4) * r,
          );
        }
        c.fill();
      }
    }
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);
  return <canvas className="wave" ref={ref} aria-hidden="true" />;
}
