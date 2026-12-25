"use client";

import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { useReducedMotion } from "framer-motion";

// The bar runs on the same 0 to 100 scale in every card: the pale band is the most this
// metric can add (its weight) and the bright part is what it added for this book.
export default function MetricCard({ name, explanation, score, points, max }) {
  const reduced = useReducedMotion();
  const data = [{ name, earned: points, unused: Math.max(0, max - points), beyond: 100 - max }];

  return (
    <section className="glass flex flex-col rounded-2xl p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3 md:block">
        <h3 className="font-semibold">{name}</h3>
        <p className="text-3xl font-bold whitespace-nowrap md:mt-2 md:text-4xl">
          {score.toFixed(2)}
          <span className="ml-1.5 text-base font-normal text-soft">of 5</span>
        </p>
      </div>
      <p className="mt-1 mb-3 text-sm leading-relaxed text-soft md:mt-2 md:mb-4">{explanation}</p>

      <div className="mt-auto">
        <div aria-hidden className="h-3">
          <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 240, height: 12 }}>
            <BarChart layout="vertical" data={data} margin={{ top: 0, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
              <XAxis type="number" domain={[0, 100]} hide />
              <YAxis type="category" dataKey="name" hide />
              <Bar dataKey="earned" stackId="a" fill="var(--color-lamp)" radius={[2, 4, 4, 2]} barSize={12} isAnimationActive={!reduced} />
              <Bar dataKey="unused" stackId="a" fill="#465078" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
              <Bar dataKey="beyond" stackId="a" fill="rgb(255 255 255 / 0.05)" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="mt-2 text-sm">
          <span className="font-semibold">{points.toFixed(1)}</span>
          <span className="text-soft"> of {max} points ({max}% weight)</span>
        </p>
      </div>
    </section>
  );
}
