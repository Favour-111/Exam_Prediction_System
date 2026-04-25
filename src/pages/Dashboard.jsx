import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  BookOpenIcon,
  QuestionMarkCircleIcon,
  ChartBarIcon,
  LightBulbIcon,
  ArrowTrendingUpIcon,
  ClockIcon,
} from "@heroicons/react/24/outline";
import useStore from "../store/useStore";
import StatsCard from "../components/StatsCard";
import PredictionCard from "../components/PredictionCard";
import TopicProbabilityChart from "../components/charts/TopicProbabilityChart";
import QuestionTypeChart from "../components/charts/QuestionTypeChart";

const Dashboard = () => {
  const {
    user,
    courses,
    predictions,
    topics,
    questions,
    loading,
    selectedCourse,
    setSelectedCourse,
    fetchCourses,
    fetchTopics,
    fetchQuestions,
    fetchPredictions,
  } = useStore();

  const selectedCourseName =
    courses.find((c) => c._id === selectedCourse)?.name || null;
  const [stats, setStats] = useState({
    totalTopics: 0,
    totalQuestions: 0,
    avgProbability: 0,
    highConfidence: 0,
  });

  useEffect(() => {
    fetchCourses().catch(() => null);
  }, [fetchCourses]);

  useEffect(() => {
    if (!selectedCourse) {
      return;
    }

    fetchTopics(selectedCourse).catch(() => null);
    fetchQuestions().catch(() => null);
    fetchPredictions(selectedCourse).catch(() => null);
  }, [selectedCourse, fetchPredictions, fetchQuestions, fetchTopics]);

  useEffect(() => {
    const aiQCount = predictions?.aiGeneratedQuestions?.length || 0;
    const totalQuestions = aiQCount > 0 ? aiQCount : questions.length;
    setStats({
      totalTopics: topics.length,
      totalQuestions,
      avgProbability:
        topics.length > 0
          ? Math.round(
              (topics.reduce(
                (acc, t) => acc + (t.predictedProbability || 0),
                0,
              ) /
                topics.length) *
                100,
            )
          : 0,
      highConfidence: topics.filter((t) => (t.predictedProbability || 0) > 0.7)
        .length,
    });
  }, [topics, questions, predictions]);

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

  // Derive top predictions — prefer topics (already normalised from aiGeneratedQuestions or topicPredictions)
  const topPredictions = topics
    .filter((t) => t.predictedProbability > 0)
    .sort((a, b) => b.predictedProbability - a.predictedProbability)
    .slice(0, 5);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <motion.div
        variants={itemVariants}
        className="card gradient-primary text-white"
      >
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">
              Good{" "}
              {new Date().getHours() < 12
                ? "Morning"
                : new Date().getHours() < 18
                  ? "Afternoon"
                  : "Evening"}
              , {user?.name?.split(" ")[0]}! 👋
            </h2>
            <p className="text-white/70">
              {user?.role === "student"
                ? "Check out the latest predictions for your upcoming exams."
                : "Manage questions and view analytics for your courses."}
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <Link
              to={user?.role === "student" ? "/predictions" : "/upload"}
              className="btn-primary bg-white text-primary-dark hover:bg-white/90 inline-flex"
            >
              {user?.role === "student"
                ? "View Predictions"
                : "Upload Questions"}
            </Link>
          </div>
        </div>
      </motion.div>

      {/* Stats Grid */}
      <motion.div
        variants={itemVariants}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        <StatsCard
          title="Study Areas"
          value={stats.totalTopics}
          icon={BookOpenIcon}
          color="accent"
          trend="+12%"
        />
        <StatsCard
          title="Questions"
          value={stats.totalQuestions}
          icon={QuestionMarkCircleIcon}
          color="secondary"
          trend="+8%"
        />
        <StatsCard
          title="Avg. Probability"
          value={`${stats.avgProbability}%`}
          icon={ChartBarIcon}
          color="primary"
        />
        <StatsCard
          title="High Confidence"
          value={stats.highConfidence}
          icon={LightBulbIcon}
          color="accent"
          description="Study areas likely to appear"
        />
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Study Area Probability Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-primary-dark">
              Study Area Probabilities
            </h3>
            <select
              className="text-sm border rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-accent/20 outline-none"
              value={selectedCourse || ""}
              onChange={(e) => setSelectedCourse(e.target.value || null)}
            >
              <option value="">All Courses</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>
                  {course.name}
                </option>
              ))}
            </select>
          </div>
          <TopicProbabilityChart topics={topics} />
        </motion.div>

        {/* Question Type Distribution */}
        <motion.div variants={itemVariants} className="card">
          <h3 className="text-lg font-semibold text-primary-dark mb-6">
            Question Types
          </h3>
          <QuestionTypeChart questions={questions} />
        </motion.div>
      </div>

      {/* Top Predictions */}
      <motion.div variants={itemVariants}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold text-primary-dark">
              Top Predictions
            </h3>
            {selectedCourseName && (
              <p className="text-xs text-gray-400 mt-0.5">
                {selectedCourseName}
              </p>
            )}
          </div>
          <a
            href="/predictions"
            className="text-accent hover:text-accent-dark text-sm font-medium"
          >
            View All →
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {topPredictions.length > 0
            ? topPredictions.map((topic, index) => (
                <PredictionCard
                  key={topic._id || index}
                  topic={topic}
                  rank={index + 1}
                  courseName={selectedCourseName}
                />
              ))
            : null}
        </div>
        {topPredictions.length === 0 && (
          <div className="card bg-gray-50 text-sm text-gray-500">
            {selectedCourse
              ? "No live prediction data is available for this course yet. Generate predictions or upload more past questions."
              : "Select a course to view live prediction results."}
          </div>
        )}
      </motion.div>

      {/* Recent Activity */}
      <motion.div variants={itemVariants} className="card">
        <h3 className="text-lg font-semibold text-primary-dark mb-4">
          Recent Activity
        </h3>
        <div className="space-y-4">
          {[
            {
              action: "Model trained",
              time: "2 hours ago",
              icon: ArrowTrendingUpIcon,
            },
            {
              action: "5 new questions uploaded",
              time: "5 hours ago",
              icon: QuestionMarkCircleIcon,
            },
            {
              action: "Predictions generated",
              time: "1 day ago",
              icon: LightBulbIcon,
            },
          ].map((activity, index) => (
            <div
              key={index}
              className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <activity.icon className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">
                  {activity.action}
                </p>
                <p className="text-xs text-gray-500 flex items-center gap-1">
                  <ClockIcon className="w-3 h-3" />
                  {activity.time}
                </p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
