import React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

const colors = ["#9b7bff", "#50c7fa", "#35d6a5", "#ffcb70", "#ff7890"];

export default function ApplicationChart({ applications, statuses }) {
  const data = statuses.map((status) => ({
    name: status,
    value: applications.filter((application) => application.status === status).length,
  }));

  return (
    <ResponsiveContainer width="100%" height={210}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          innerRadius={58}
          outerRadius={83}
          paddingAngle={4}
          animationDuration={900}
        >
          {statuses.map((status, index) => (
            <Cell key={status} fill={colors[index]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--line)",
            borderRadius: 12,
            color: "var(--text)",
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
