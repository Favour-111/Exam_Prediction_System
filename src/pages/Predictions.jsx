import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  LightBulbIcon,
  ArrowPathIcon,
  FunnelIcon,
  SparklesIcon,
  DocumentTextIcon,
  ExclamationTriangleIcon,
  ClipboardDocumentListIcon,
  CalendarDaysIcon,
  ArrowTrendingUpIcon,
  ChartBarIcon,
  CheckBadgeIcon,
} from "@heroicons/react/24/outline";
import useStore from "../store/useStore";
import PredictionCard from "../components/PredictionCard";
import TopicProbabilityChart from "../components/charts/TopicProbabilityChart";
import toast from "react-hot-toast";

const confidenceColor = (pct) => {
  if (pct >= 70) return "text-green-600 bg-green-50 border-green-200";
  if (pct >= 40) return "text-amber-600 bg-amber-50 border-amber-200";
  return "text-red-500 bg-red-50 border-red-200";
};

const probabilityBarColor = (pct) => {
  if (pct >= 70) return "bg-green-500";
  if (pct >= 40) return "bg-amber-400";
  return "bg-red-400";
};

const trendIcon = (trend) => {
  if (trend === "increasing") return "↑";
  if (trend === "decreasing") return "↓";
  return "→";
};

const Predictions = () => {
  const {
    predictions,
    topics,
    courses,
    selectedCourse,
    setSelectedCourse,
    fetchCourses,
    fetchTopics,
    fetchQuestions,
    fetchPredictions,
    generatePredictions,
    user,
  } = useStore();
  const [filter, setFilter] = useState("all");
  const [generating, setGenerating] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState(null);

  // Prefer AI-generated questions from Groq; fall back to legacy generated questions
  const aiGeneratedQuestions = predictions?.aiGeneratedQuestions || [];
  const legacyGeneratedQuestions = predictions?.generatedQuestions || [];
  const displayedPredictedQuestions =
    aiGeneratedQuestions.length > 0
      ? aiGeneratedQuestions
      : legacyGeneratedQuestions;

  const aiAnalysis = predictions?.aiAnalysis || null;
  const overallConfidence = aiAnalysis?.overallConfidence || null;
  const usingAI = aiGeneratedQuestions.length > 0;
  const usingFallbackModel =
    !usingAI && predictions?.modelVersion === "heuristic-fallback";

  useEffect(() => {
    fetchCourses().catch(() => null);
  }, [fetchCourses]);

  useEffect(() => {
    if (!selectedCourse) return;
    fetchQuestions({ course: selectedCourse })
      .then(() => fetchPredictions(selectedCourse))
      .then(() => fetchTopics(selectedCourse))
      .catch(() => null);
  }, [selectedCourse, fetchPredictions, fetchQuestions, fetchTopics]);

  const handleGenerate = async () => {
    if (!user || (user.role !== "admin" && user.role !== "lecturer")) {
      toast.error("Only admins and lecturers can generate predictions");
      return;
    }
    if (!selectedCourse) {
      toast.error("Select a course before generating predictions");
      return;
    }
    setGenerating(true);
    try {
      await generatePredictions(selectedCourse);
      await fetchTopics(selectedCourse);
      toast.success("AI predictions generated successfully!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to generate predictions",
      );
    }
    setGenerating(false);
  };

  const filteredTopics = topics
    .filter((topic) => {
      const probability = topic.predictedProbability || 0;
      if (filter === "high") return probability >= 0.7;
      if (filter === "medium") return probability >= 0.4 && probability < 0.7;
      if (filter === "low") return probability < 0.4;
      return true;
    })
    .sort(
      (a, b) => (b.predictedProbability || 0) - (a.predictedProbability || 0),
    );

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-primary-dark flex items-center gap-2">
            <LightBulbIcon className="w-7 h-7 text-accent" />
            AI Exam Predictions
          </h2>
          <p className="text-gray-500 mt-1">
            The AI reads your past questions across all years, compares
            patterns, and generates the most likely exam questions with
            probability scores.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedCourse || ""}
            onChange={(e) => setSelectedCourse(e.target.value || null)}
            className="input-field min-w-56"
          >
            <option value="">Select Course</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.code} - {course.name}
              </option>
            ))}
          </select>
          {(user?.role === "admin" || user?.role === "lecturer") && (
            <button
              onClick={handleGenerate}
              disabled={generating || !selectedCourse}
              className="btn-primary flex items-center gap-2"
            >
              {generating ? (
                <ArrowPathIcon className="w-5 h-5 animate-spin" />
              ) : (
                <SparklesIcon className="w-5 h-5" />
              )}
              {generating ? "Analysing…" : "Generate Predictions"}
            </button>
          )}
        </div>
      </motion.div>

      {/* Overall confidence banner (AI mode only) */}
      {usingAI && overallConfidence !== null && (
        <motion.div
          variants={itemVariants}
          className="card bg-gradient-to-r from-accent/10 to-secondary-dark/10 border border-accent/30"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-6">
            <div className="flex items-center gap-4">
              <div
                className={`w-20 h-20 rounded-full border-4 flex items-center justify-center text-2xl font-bold ${confidenceColor(overallConfidence)}`}
              >
                {overallConfidence}%
              </div>
              <div>
                <p className="text-lg font-bold text-primary-dark">
                  Overall Prediction Confidence
                </p>
                <p className="text-sm text-gray-500 mt-0.5">
                  Based on {aiAnalysis?.totalQuestionsAnalyzed || 0} questions
                  from{" "}
                  {(aiAnalysis?.yearsAnalyzed || []).join(", ") ||
                    "multiple years"}
                </p>
              </div>
            </div>
            {aiAnalysis?.summary && (
              <p className="text-sm text-gray-600 leading-6 md:border-l md:border-gray-200 md:pl-6 flex-1">
                {aiAnalysis.summary}
              </p>
            )}
          </div>

          {/* Years analyzed badges */}
          {aiAnalysis?.yearsAnalyzed?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {aiAnalysis.yearsAnalyzed.map((year) => (
                <span
                  key={year}
                  className="flex items-center gap-1 px-3 py-1 rounded-full bg-white border border-accent/30 text-xs font-medium text-accent"
                >
                  <CalendarDaysIcon className="w-3.5 h-3.5" />
                  {year}
                </span>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Fallback mode warning */}
      {usingFallbackModel && (
        <motion.div
          variants={itemVariants}
          className="card bg-amber-50 border-l-4 border-amber-400"
        >
          <div className="flex items-start gap-3">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-600 mt-0.5" />
            <div>
              <h3 className="font-semibold text-amber-900">
                Heuristic Mode (Groq unavailable)
              </h3>
              <p className="text-sm text-amber-800 mt-1 leading-6">
                The AI service could not be reached, so a built-in weighted
                algorithm was used instead. Results are still based on question
                history, recency, and lecturer notes — but without the deep
                cross-year language analysis.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Recurring topics from AI analysis */}
      {usingAI && aiAnalysis?.recurringTopics?.length > 0 && (
        <motion.div variants={itemVariants} className="card">
          <div className="flex items-center gap-2 mb-4">
            <ArrowTrendingUpIcon className="w-5 h-5 text-accent" />
            <h3 className="text-lg font-semibold text-primary-dark">
              Recurring Topics Across Years
            </h3>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            These topics appeared in multiple years of past questions — the more
            years, the higher the chance they appear again.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {aiAnalysis.recurringTopics.slice(0, 10).map((item, index) => (
              <div
                key={index}
                className="flex items-start gap-3 rounded-xl border border-gray-100 p-4"
              >
                <CheckBadgeIcon className="w-5 h-5 text-accent mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary-dark truncate">
                    {item.topic}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Appeared in:{" "}
                    <span className="font-medium text-gray-700">
                      {(item.appearedInYears || []).join(", ")}
                    </span>
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-400">
                      Frequency: {item.frequency}
                    </span>
                    {item.trend && (
                      <span
                        className={`text-xs font-medium ${
                          item.trend === "increasing"
                            ? "text-green-600"
                            : item.trend === "decreasing"
                              ? "text-red-500"
                              : "text-gray-500"
                        }`}
                      >
                        {trendIcon(item.trend)}{" "}
                        {item.trend.charAt(0).toUpperCase() +
                          item.trend.slice(1)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* AI Insights */}
      {predictions?.insights && predictions.insights.length > 0 && (
        <motion.div
          variants={itemVariants}
          className="card bg-gradient-to-r from-accent/5 to-secondary-dark/5 border-l-4 border-accent"
        >
          <h3 className="font-semibold text-primary-dark mb-3 flex items-center gap-2">
            <SparklesIcon className="w-5 h-5 text-accent" />
            AI Insights
          </h3>
          <ul className="space-y-2">
            {predictions.insights.map((insight, index) => (
              <li
                key={index}
                className="text-sm text-gray-600 flex items-start gap-2"
              >
                <span className="text-accent mt-0.5 shrink-0">•</span>
                {insight}
              </li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* AI Generated Predicted Questions — the CORE feature */}
      {displayedPredictedQuestions.length > 0 && (
        <motion.div variants={itemVariants} className="card">
          <div className="flex items-center gap-2 mb-2">
            <ClipboardDocumentListIcon className="w-5 h-5 text-accent" />
            <h3 className="text-lg font-semibold text-primary-dark">
              {usingAI
                ? "AI-Generated Predicted Questions"
                : "Predicted Exam Questions"}
            </h3>
          </div>
          <p className="text-sm text-gray-500 mb-5 leading-6">
            {usingAI
              ? "These questions were generated by the AI after comparing your past papers across all uploaded years. The percentage shows how likely each question is to appear based on how many years it recurred and lecturer note signals."
              : "These questions were generated from question patterns, topic frequency, and lecturer notes."}
          </p>
          <div className="space-y-4">
            {displayedPredictedQuestions.map((q, index) => {
              const pct = usingAI
                ? q.probability
                : Math.round((q.probability || 0) * 100);
              const isExpanded = expandedQuestion === index;
              return (
                <div
                  key={index}
                  className="rounded-xl border border-gray-100 overflow-hidden"
                >
                  {/* Question header with probability */}
                  <div
                    className="flex items-start gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                    onClick={() =>
                      setExpandedQuestion(isExpanded ? null : index)
                    }
                  >
                    {/* Probability circle */}
                    <div
                      className={`shrink-0 w-14 h-14 rounded-full border-2 flex items-center justify-center text-sm font-bold ${confidenceColor(pct)}`}
                    >
                      {pct}%
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap gap-2 mb-2">
                        {(usingAI ? q.topic : q.topicName) && (
                          <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-xs font-medium">
                            {usingAI ? q.topic : q.topicName}
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs">
                          {(usingAI ? q.questionType : q.questionType) ||
                            "Theory"}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs">
                          {q.difficulty || "Medium"}
                        </span>
                        {usingAI && (q.appearedInYears || []).length > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 text-xs flex items-center gap-1">
                            <CalendarDaysIcon className="w-3 h-3" />
                            {q.appearedInYears.join(", ")}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-gray-800 leading-6">
                        {usingAI ? q.question : q.text}
                      </p>
                      {/* Probability bar */}
                      <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${probabilityBarColor(pct)}`}
                          style={{ width: `${Math.min(pct, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  {/* Expanded reasoning */}
                  {isExpanded && (usingAI ? q.reasoning : q.rationale) && (
                    <div className="px-4 pb-4 pt-0 border-t border-gray-50 bg-gray-50">
                      <p className="text-xs text-gray-500 leading-5 pt-3">
                        <span className="font-semibold text-gray-600">
                          Why this question?{" "}
                        </span>
                        {usingAI ? q.reasoning : q.rationale}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Topic probability chart + filter */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center gap-4"
      >
        <div className="flex items-center gap-2">
          <FunnelIcon className="w-5 h-5 text-gray-400" />
          <span className="text-sm font-medium text-gray-500">
            Filter areas:
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", "high", "medium", "low"].map((value) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`px-4 py-1.5 rounded-xl text-sm font-medium transition-all ${
                filter === value
                  ? "bg-accent text-white"
                  : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-100"
              }`}
            >
              {value === "all"
                ? "All"
                : `${value.charAt(0).toUpperCase() + value.slice(1)} Confidence`}
            </button>
          ))}
        </div>
      </motion.div>

      <motion.div variants={itemVariants} className="card">
        <div className="flex items-center gap-2 mb-5">
          <ChartBarIcon className="w-5 h-5 text-accent" />
          <h3 className="text-lg font-semibold text-primary-dark">
            Topic Probability Distribution
          </h3>
        </div>
        <TopicProbabilityChart topics={filteredTopics} />
      </motion.div>

      {/* Predicted study area cards */}
      <motion.div variants={itemVariants}>
        <h3 className="text-lg font-semibold text-primary-dark mb-4">
          Predicted Study Areas
        </h3>
        {filteredTopics.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredTopics.map((topic, index) => (
              <PredictionCard
                key={topic._id || index}
                topic={topic}
                rank={index + 1}
              />
            ))}
          </div>
        ) : (
          <div className="card bg-gray-50 text-sm text-gray-500 text-center py-8">
            {selectedCourse
              ? "No predictions yet. Upload past questions for multiple years then click Generate Predictions."
              : "Select a course above to view predictions."}
          </div>
        )}
      </motion.div>

      {/* Footer metadata */}
      {predictions?.modelVersion && (
        <motion.div
          variants={itemVariants}
          className="text-center text-xs text-gray-400"
        >
          Model: {predictions.modelVersion}
          {typeof predictions.modelAccuracy === "number" &&
            ` | Accuracy: ${Math.round(predictions.modelAccuracy * 100)}%`}
          {predictions.generatedAt &&
            ` | Generated: ${new Date(predictions.generatedAt).toLocaleDateString()}`}
        </motion.div>
      )}
    </motion.div>
  );
};

export default Predictions;
