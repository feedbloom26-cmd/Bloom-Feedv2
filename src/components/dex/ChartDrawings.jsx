import React from "react";

export default function ChartDrawings({ drawings, chartWidth, chartHeight, xScale, yScale }) {
  if (!drawings || drawings.length === 0) return null;

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{ width: chartWidth, height: chartHeight }}
    >
      {drawings.map((drawing, index) => {
        if (drawing.type === "trendline" && drawing.points?.length === 2) {
          const x1 = xScale ? xScale(drawing.points[0].x) : drawing.points[0].x;
          const y1 = yScale ? yScale(drawing.points[0].y) : drawing.points[0].y;
          const x2 = xScale ? xScale(drawing.points[1].x) : drawing.points[1].x;
          const y2 = yScale ? yScale(drawing.points[1].y) : drawing.points[1].y;

          return (
            <line
              key={index}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={drawing.color || "#3b82f6"}
              strokeWidth={2}
              strokeDasharray={drawing.dashed ? "5 5" : "none"}
            />
          );
        }

        if (drawing.type === "horizontal" && drawing.y) {
          const y = yScale ? yScale(drawing.y) : drawing.y;

          return (
            <g key={index}>
              <line
                x1={0}
                y1={y}
                x2={chartWidth}
                y2={y}
                stroke={drawing.color || "#a855f7"}
                strokeWidth={1.5}
                strokeDasharray="5 5"
              />
              <text
                x={10}
                y={y - 5}
                fill={drawing.color || "#a855f7"}
                fontSize="11"
                fontWeight="bold"
              >
                {drawing.label || drawing.y.toFixed(6)}
              </text>
            </g>
          );
        }

        if (drawing.type === "annotation" && drawing.x && drawing.y) {
          const x = xScale ? xScale(drawing.x) : drawing.x;
          const y = yScale ? yScale(drawing.y) : drawing.y;

          return (
            <g key={index}>
              <rect
                x={x - 2}
                y={y - 14}
                width={drawing.text ? drawing.text.length * 7 + 8 : 50}
                height={18}
                fill="rgba(0, 0, 0, 0.7)"
                rx={3}
              />
              <text
                x={x + 2}
                y={y}
                fill={drawing.color || "#10b981"}
                fontSize="11"
                fontWeight="bold"
              >
                {drawing.text || "Note"}
              </text>
            </g>
          );
        }

        return null;
      })}
    </svg>
  );
}