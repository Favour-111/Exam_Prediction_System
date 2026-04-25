import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
);

const TopicProbabilityChart = ({ topics }) => {
  if (!topics.length) {
    return (
      <div className="h-72 flex items-center justify-center text-sm text-gray-500 bg-gray-50 rounded-xl">
        No study-area data available yet.
      </div>
    );
  }

  const sortedTopics = [...topics]
    .sort(
      (a, b) => (b.predictedProbability || 0) - (a.predictedProbability || 0),
    )
    .slice(0, 8);

  const data = {
    labels: sortedTopics.map((t) => t.name),
    datasets: [
      {
        label: "Probability",
        data: sortedTopics.map((t) =>
          Math.round((t.predictedProbability || 0) * 100),
        ),
        backgroundColor: sortedTopics.map((t, i) => {
          const prob = t.predictedProbability || 0;
          if (prob >= 0.7) return "rgba(95, 149, 152, 0.8)";
          if (prob >= 0.4) return "rgba(29, 84, 109, 0.7)";
          return "rgba(6, 30, 41, 0.5)";
        }),
        borderColor: sortedTopics.map((t, i) => {
          const prob = t.predictedProbability || 0;
          if (prob >= 0.7) return "#5F9598";
          if (prob >= 0.4) return "#1D546D";
          return "#061E29";
        }),
        borderWidth: 1,
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#061E29",
        titleFont: { family: "Poppins", size: 12 },
        bodyFont: { family: "Poppins", size: 12 },
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (context) => `Probability: ${context.raw}%`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          font: { family: "Poppins", size: 11 },
          color: "#6B7280",
          maxRotation: 45,
          minRotation: 45,
        },
      },
      y: {
        grid: { color: "#F3F4F6" },
        ticks: {
          font: { family: "Poppins", size: 11 },
          color: "#6B7280",
          callback: (value) => `${value}%`,
        },
        max: 100,
        beginAtZero: true,
      },
    },
  };

  return (
    <div className="h-72">
      <Bar data={data} options={options} />
    </div>
  );
};

export default TopicProbabilityChart;
