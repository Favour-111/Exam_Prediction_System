import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

const DifficultyChart = ({ questions }) => {
  if (!questions.length) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-gray-500 bg-gray-50 rounded-xl">
        No difficulty data available yet.
      </div>
    );
  }

  // Calculate difficulty distribution
  const difficultyCount = questions.reduce((acc, q) => {
    const difficulty = q.difficulty || "Medium";
    acc[difficulty] = (acc[difficulty] || 0) + 1;
    return acc;
  }, {});

  const data = {
    labels: Object.keys(difficultyCount),
    datasets: [
      {
        data: Object.values(difficultyCount),
        backgroundColor: [
          "#5F9598", // Easy - Accent
          "#1D546D", // Medium - Secondary
          "#061E29", // Hard - Primary
        ],
        borderColor: "#FFFFFF",
        borderWidth: 4,
        hoverOffset: 8,
        cutout: "65%",
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          font: { family: "Poppins", size: 12 },
          color: "#4B5563",
          padding: 20,
          usePointStyle: true,
          pointStyle: "circle",
        },
      },
      tooltip: {
        backgroundColor: "#061E29",
        titleFont: { family: "Poppins", size: 12 },
        bodyFont: { family: "Poppins", size: 12 },
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (context) => {
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = Math.round((context.raw / total) * 100);
            return `${context.label}: ${context.raw} (${percentage}%)`;
          },
        },
      },
    },
  };

  const total = Object.values(difficultyCount).reduce((a, b) => a + b, 0);

  return (
    <div className="relative h-64">
      <Doughnut data={data} options={options} />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <p className="text-3xl font-bold text-primary-dark">{total}</p>
          <p className="text-xs text-gray-500">Total</p>
        </div>
      </div>
    </div>
  );
};

export default DifficultyChart;
