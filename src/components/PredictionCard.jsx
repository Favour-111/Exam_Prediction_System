import { motion } from "framer-motion";
import { FireIcon } from "@heroicons/react/24/solid";

const PredictionCard = ({ topic, rank, courseName }) => {
  const probability = Math.round((topic.predictedProbability || 0) * 100);
  const questionCount = topic.questionCount || 0;

  const getConfidenceColor = (prob) => {
    if (prob >= 70) return "text-green-500 bg-green-50";
    if (prob >= 40) return "text-yellow-500 bg-yellow-50";
    return "text-gray-500 bg-gray-50";
  };

  const getConfidenceLabel = (prob) => {
    if (prob >= 70) return "High";
    if (prob >= 40) return "Medium";
    return "Low";
  };

  return (
    <motion.div
      whileHover={{ scale: 1.02, y: -2 }}
      className="card relative overflow-hidden"
    >
      {/* Rank Badge */}
      {rank <= 3 && (
        <div className="absolute top-3 right-3">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center ${
              rank === 1
                ? "bg-yellow-100 text-yellow-600"
                : rank === 2
                  ? "bg-gray-100 text-gray-600"
                  : "bg-orange-100 text-orange-600"
            }`}
          >
            {rank === 1 ? <span className="text-base leading-none">👑</span> : `#${rank}`}
          </div>
        </div>
      )}

      {/* Study Area Name */}
      <h4 className="text-lg font-semibold text-primary-dark pr-10 mb-1">
        {topic.name}
      </h4>
      {courseName && (
        <span className="inline-block text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full mb-3">
          {courseName}
        </span>
      )}

      {/* Probability Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-500">Probability</span>
          <span className="font-semibold text-primary-dark">
            {probability}%
          </span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${probability}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={`h-full rounded-full ${
              probability >= 70
                ? "bg-gradient-to-r from-green-400 to-green-500"
                : probability >= 40
                  ? "bg-gradient-to-r from-yellow-400 to-yellow-500"
                  : "bg-gradient-to-r from-gray-300 to-gray-400"
            }`}
          />
        </div>
      </div>

      {/* Info Row */}
      <div className="flex items-center justify-between">
        <div
          className={`px-3 py-1 rounded-full text-xs font-medium ${getConfidenceColor(probability)}`}
        >
          {getConfidenceLabel(probability)} Confidence
        </div>

        <div className="flex items-center gap-1 text-xs text-gray-500">
          <FireIcon
            className={`w-4 h-4 ${questionCount >= 3 ? "text-orange-500" : "text-gray-300"}`}
          />
          <span>Questions: {questionCount}</span>
        </div>
      </div>
    </motion.div>
  );
};

export default PredictionCard;
