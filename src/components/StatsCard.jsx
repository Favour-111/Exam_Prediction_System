import { motion } from "framer-motion";
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
} from "@heroicons/react/24/outline";

const StatsCard = ({
  title,
  value,
  icon: Icon,
  color = "accent",
  trend,
  description,
}) => {
  const colorClasses = {
    accent: "bg-accent/10 text-accent",
    secondary: "bg-secondary-dark/10 text-secondary-dark",
    primary: "bg-primary-dark/10 text-primary-dark",
  };

  const trendPositive = trend && trend.startsWith("+");

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="card flex items-start justify-between"
    >
      <div>
        <p className="text-sm text-gray-500 mb-1">{title}</p>
        <p className="text-3xl font-bold text-primary-dark">{value}</p>
        {trend && (
          <div
            className={`flex items-center gap-1 mt-2 text-sm ${trendPositive ? "text-green-500" : "text-red-500"}`}
          >
            {trendPositive ? (
              <ArrowTrendingUpIcon className="w-4 h-4" />
            ) : (
              <ArrowTrendingDownIcon className="w-4 h-4" />
            )}
            <span>{trend}</span>
            <span className="text-gray-400">vs last month</span>
          </div>
        )}
        {description && (
          <p className="text-xs text-gray-400 mt-2">{description}</p>
        )}
      </div>
      <div
        className={`w-12 h-12 rounded-xl ${colorClasses[color]} flex items-center justify-center`}
      >
        <Icon className="w-6 h-6" />
      </div>
    </motion.div>
  );
};

export default StatsCard;
