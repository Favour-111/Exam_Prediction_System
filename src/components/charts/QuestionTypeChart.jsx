import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

ChartJS.register(ArcElement, Tooltip, Legend);

const QuestionTypeChart = ({ questions }) => {
  if (!questions.length) {
    return (
      <div className="h-64 flex items-center justify-center text-sm text-gray-500 bg-gray-50 rounded-xl">
        No question type data available yet.
      </div>
    );
  }

  // Calculate type distribution
  const typeCount = questions.reduce((acc, q) => {
    const type = q.questionType || "Theory";
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const data = {
    labels: Object.keys(typeCount),
    datasets: [
      {
        data: Object.values(typeCount),
        backgroundColor: [
          "#5F9598",
          "#1D546D",
          "#061E29",
          "#7AB0B3",
          "#4A7A7D",
        ],
        borderColor: "#FFFFFF",
        borderWidth: 3,
        hoverOffset: 10,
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
          font: { family: "Poppins", size: 11 },
          color: "#4B5563",
          padding: 15,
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

  return (
    <div className="h-64">
      <Pie data={data} options={options} />
    </div>
  );
};

export default QuestionTypeChart;
