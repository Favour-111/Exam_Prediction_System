import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  AcademicCapIcon,
  DocumentTextIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import useStore from "../store/useStore";
import TopicProbabilityChart from "../components/charts/TopicProbabilityChart";
import QuestionTypeChart from "../components/charts/QuestionTypeChart";
import DifficultyChart from "../components/charts/DifficultyChart";

const Analytics = () => {
  const {
    topics,
    questions,
    predictions,
    courses,
    selectedCourse,
    setSelectedCourse,
    fetchCourses,
    fetchTopics,
    fetchQuestions,
    fetchPredictions,
  } = useStore();
  const [dateRange, setDateRange] = useState("30d");

  useEffect(() => {
    fetchCourses().catch(() => null);
  }, [fetchCourses]);

  useEffect(() => {
    if (!selectedCourse) {
      return;
    }

    fetchQuestions({ course: selectedCourse })
      .then(() => fetchPredictions(selectedCourse))
      .then(() => fetchTopics(selectedCourse))
      .catch(() => null);
  }, [selectedCourse, fetchPredictions, fetchQuestions, fetchTopics]);

  const totalQuestions = questions.length;
  const totalTopics = topics.length;
  const avgAccuracy = predictions?.modelAccuracy
    ? Math.round(predictions.modelAccuracy * 100)
    : 0;
  const highConfTopics = topics.filter(
    (topic) => (topic.predictedProbability || 0) > 0.7,
  ).length;
  const topicsWithNotes = predictions?.insights?.length || 0;
  const questionCountByTopic = questions.reduce((accumulator, question) => {
    const topicId =
      question.conceptLabel || question.topic?.name || "Core Course Material";
    accumulator[topicId] = (accumulator[topicId] || 0) + 1;
    return accumulator;
  }, {});
  const courseCoverage = totalQuestions > 0 ? 100 : 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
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
      <motion.div
        variants={itemVariants}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-bold text-primary-dark flex items-center gap-2">
            <ChartBarIcon className="w-7 h-7 text-accent" />
            Analytics Dashboard
          </h2>
          <p className="text-gray-500 mt-1">
            Comprehensive insights into predictions and trends
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={selectedCourse || ""}
            onChange={(e) => setSelectedCourse(e.target.value || null)}
            className="input-field w-64"
          >
            <option value="">Select Course</option>
            {courses.map((course) => (
              <option key={course._id} value={course._id}>
                {course.code} - {course.name}
              </option>
            ))}
          </select>

          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="input-field w-40"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="all">All time</option>
          </select>
        </div>
      </motion.div>

      {selectedCourse && (
        <motion.div
          variants={itemVariants}
          className="card bg-gray-50 border-l-4 border-accent"
        >
          <div className="flex items-start gap-3">
            <SparklesIcon className="w-5 h-5 text-accent mt-0.5" />
            <div>
              <h3 className="text-lg font-semibold text-primary-dark">
                Plain-Language Summary
              </h3>
              <p className="text-sm text-gray-600 mt-2 leading-6">
                This dashboard explains which study areas are strongest, how
                many past questions support each area, and whether lecturer
                notes are reinforcing the prediction. Use high-confidence study
                areas as your first revision targets, then work through the
                medium-confidence areas.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="card bg-gradient-to-br from-accent/10 to-accent/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Course Coverage</p>
              <p className="text-3xl font-bold text-primary-dark">
                {courseCoverage}%
              </p>
              <p className="text-xs text-green-500 mt-1">
                {selectedCourse
                  ? "Course prediction loaded"
                  : "Select a course"}
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
              <ArrowTrendingUpIcon className="w-6 h-6 text-accent" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Total Questions</p>
              <p className="text-3xl font-bold text-primary-dark">
                {totalQuestions}
              </p>
              <p className="text-xs text-gray-400 mt-1">In database</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-secondary-dark/10 flex items-center justify-center">
              <DocumentTextIcon className="w-6 h-6 text-secondary-dark" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Study Areas</p>
              <p className="text-3xl font-bold text-primary-dark">
                {totalTopics}
              </p>
              <p className="text-xs text-gray-400 mt-1">Derived study areas</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-primary-dark/10 flex items-center justify-center">
              <AcademicCapIcon className="w-6 h-6 text-primary-dark" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Strong Study Areas</p>
              <p className="text-3xl font-bold text-primary-dark">
                {highConfTopics}
              </p>
              <p className="text-xs text-accent mt-1">
                Study areas most likely to appear
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
              <ChartBarIcon className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Insight Signals</p>
              <p className="text-3xl font-bold text-primary-dark">
                {topicsWithNotes}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Lecturer guidance included
              </p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-100 flex items-center justify-center">
              <DocumentTextIcon className="w-6 h-6 text-amber-600" />
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants} className="card">
          <h3 className="text-lg font-semibold text-primary-dark mb-6">
            Study Area Priority Overview
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            Higher bars mean stronger evidence from past questions, concept
            recurrence, and lecturer input.
          </p>
          <TopicProbabilityChart topics={topics} />
        </motion.div>

        <motion.div variants={itemVariants} className="card">
          <h3 className="text-lg font-semibold text-primary-dark mb-6">
            Expected Question Styles
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            This shows the kinds of questions students should prepare for most.
          </p>
          <QuestionTypeChart questions={questions} />
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={itemVariants} className="card">
          <h3 className="text-lg font-semibold text-primary-dark mb-6">
            Difficulty Expectation
          </h3>
          <p className="text-sm text-gray-500 mb-4">
            Use this to judge whether revision should lean toward foundational
            or demanding questions.
          </p>
          <DifficultyChart questions={questions} />
        </motion.div>

        <motion.div variants={itemVariants} className="card lg:col-span-2">
          <h3 className="text-lg font-semibold text-primary-dark mb-4">
            Study Area Summary In Plain Language
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-sm text-gray-500 border-b">
                  <th className="pb-3 font-medium">Study Area</th>
                  <th className="pb-3 font-medium">Past Questions</th>
                  <th className="pb-3 font-medium">Prediction Strength</th>
                  <th className="pb-3 font-medium">Support</th>
                  <th className="pb-3 font-medium">What It Means</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {topics.slice(0, 6).map((topic) => (
                  <tr
                    key={topic._id}
                    className="border-b border-gray-50 hover:bg-gray-50"
                  >
                    <td className="py-3 font-medium text-gray-800">
                      {topic.name}
                    </td>
                    <td className="py-3 text-gray-600">
                      {topic.questionCount ||
                        questionCountByTopic[topic.name] ||
                        0}
                    </td>
                    <td className="py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-accent rounded-full"
                            style={{
                              width: `${(topic.predictedProbability || 0) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-gray-600">
                          {Math.round((topic.predictedProbability || 0) * 100)}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          (topic.questionCount || 0) >= 3
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {topic.questionCount || 0} question
                        {(topic.questionCount || 0) === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="text-xs text-gray-500">
                        {(topic.predictedProbability || 0) >= 0.7
                          ? "High"
                          : (topic.predictedProbability || 0) >= 0.4
                            ? "Medium"
                            : "Low"}
                      </span>
                    </td>
                  </tr>
                ))}
                {topics.length === 0 && (
                  <tr>
                    <td colSpan="5" className="py-6 text-center text-gray-500">
                      {selectedCourse
                        ? "No analytics data is available for this course yet."
                        : "Select a course to view analytics."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      <motion.div variants={itemVariants} className="card bg-gray-50">
        <h3 className="text-lg font-semibold text-primary-dark mb-4">
          Model Information
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Algorithm</p>
            <p className="font-medium text-primary-dark">Random Forest</p>
          </div>
          <div>
            <p className="text-gray-500">Version</p>
            <p className="font-medium text-primary-dark">
              {predictions?.modelVersion || "Not available"}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Last Trained</p>
            <p className="font-medium text-primary-dark">
              {predictions?.generatedAt
                ? new Date(predictions.generatedAt).toLocaleDateString()
                : "Not yet trained"}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Features Used</p>
            <p className="font-medium text-primary-dark">
              Past questions, years, similarity matches, lecturer notes
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Analytics;
