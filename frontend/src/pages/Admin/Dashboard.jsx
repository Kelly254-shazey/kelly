'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Users, ShoppingBag, Video, DollarSign, TrendingUp, 
  AlertCircle, Eye, Activity, Server, Database, HardDrive,
  Bell, RefreshCw, ChevronRight
} from 'lucide-react';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { adminAPI } from '../../services/api';
import LoadingSpinner from '../../components/Common/LoadingSpinner';

import {
  LineChart, Line, CartesianGrid,
  XAxis, YAxis, Tooltip, ResponsiveContainer
} from 'recharts';

/* --------------------------------------------------------------- */
/*                        Admin Dashboard (Full)                    */
/* --------------------------------------------------------------- */
const AdminDashboard = () => {

  const navigate = useNavigate();          // ✔ Correct for React.js routing
  const { user } = useAuth();
  const socket = useSocket();

  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [systemHealth, setSystemHealth] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  /* --------------------- Fetch Data --------------------- */
  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsRes, activityRes, chartRes, healthRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getActivities({ limit: 10 }),
        adminAPI.getRevenueChart({ days: 30 }),
        adminAPI.getSystemHealth()
      ]);

      setStats(statsRes.data.stats);
      setActivities(activityRes.data.activities || []);
      setChartData(chartRes.data.data || []);
      setSystemHealth(healthRes.data);

    } catch (err) {
      console.error('Admin dashboard error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  /* --------------------- Socket Updates --------------------- */
  useEffect(() => {
    if (!socket) return;

    socket.on('admin_activity', (activity) => {
      setActivities(prev => [activity, ...prev.slice(0, 9)]);
    });

    socket.on('stats_update', (update) => {
      setStats(prev => ({ ...prev, ...update }));
    });

    return () => {
      socket.off('admin_activity');
      socket.off('stats_update');
    };
  }, [socket]);

  /* --------------------- Refresh --------------------- */
  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setTimeout(() => setRefreshing(false), 500);
  };

  /* --------------------- Formatters --------------------- */
  const formatCurrency = (amount) => `KSh ${Number(amount).toLocaleString()}`;
  const formatCount = (count) => {
    if (count >= 1_000_000) return (count / 1_000_000).toFixed(1) + 'M';
    if (count >= 1_000) return (count / 1_000).toFixed(1) + 'K';
    return count.toString();
  };

  if (loading) return <LoadingSpinner size="large" />;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">Platform overview and management</p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className={`p-3 rounded-xl transition-all ${refreshing ? 'animate-spin' : ''}`}
            disabled={refreshing}
          >
            <RefreshCw className="h-5 w-5 text-gray-600 dark:text-gray-400" />
          </button>
          <button className="p-3 bg-gray-100 dark:bg-gray-800 rounded-xl">
            <Bell className="h-5 w-5 text-gray-600 dark:text-gray-400" />
          </button>
        </div>

      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard 
          icon={Users}
          title="Total Users"
          value={formatCount(stats.total_users)}
          change="+12%"
          trend="up"
          color="from-blue-500 to-cyan-500"
        />
        <StatCard 
          icon={ShoppingBag}
          title="Marketplace Sales"
          value={formatCurrency(stats.marketplace_sales)}
          change="+8%"
          trend="up"
          color="from-green-500 to-emerald-500"
        />
        <StatCard 
          icon={Video}
          title="Active Streams"
          value={stats.live_streams}
          change="+23%"
          trend="up"
          color="from-purple-500 to-pink-500"
        />
        <StatCard 
          icon={DollarSign}
          title="Revenue"
          value={formatCurrency(stats.revenue)}
          change="+15%"
          trend="up"
          color="from-yellow-500 to-orange-500"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Chart + Activities */}
        <div className="lg:col-span-2 space-y-6">

          {/* Revenue Chart */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Revenue Trend
              </h3>
              <TrendingUp className="h-5 w-5 text-green-500" />
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis dataKey="date" stroke="#9CA3AF" />
                  <YAxis stroke="#9CA3AF" />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1F2937', borderRadius: '8px' }}
                    labelStyle={{ color: '#F3F4F6' }}
                  />
                  <Line 
                    type="monotone"
                    dataKey="revenue"
                    stroke="#10B981"
                    strokeWidth={3}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activities */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Recent Activities
            </h3>

            <div className="space-y-4 max-h-96 overflow-y-auto">

              {activities.length === 0 ? (
                <p className="text-center text-gray-500 dark:text-gray-400 py-8">
                  No recent activity
                </p>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 
                      ${act.type === 'user' ? 'bg-green-500' :
                        act.type === 'sale' ? 'bg-blue-500' :
                        act.type === 'stream' ? 'bg-purple-500' :
                        act.type === 'report' ? 'bg-red-500' : 'bg-gray-500'}
                    `} />

                    <div className="flex-1">
                      <p className="text-sm text-gray-900 dark:text-white">{act.message}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{act.time}</p>
                    </div>

                  </div>
                ))
              )}

            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">

          {/* Quick Actions */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Quick Actions
            </h3>

            <div className="space-y-2">
              <ActionLink to="/admin/users" icon={Users} label="Manage Users" />
              <ActionLink to="/admin/marketplace" icon={ShoppingBag} label="Marketplace" />
              <ActionLink to="/admin/streams" icon={Video} label="Live Streams" />
              <ActionLink to="/admin/reports" icon={AlertCircle} label="Reports" />
              <ActionLink to="/admin/ads" icon={Eye} label="Ad Management" />
              <ActionLink to="/admin/settings" icon={Activity} label="System Settings" />
            </div>
          </div>

          {/* System Status */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              System Status
            </h3>

            <div className="space-y-3">

              <StatusItem
                icon={Server}
                label="API"
                status={systemHealth.api?.status || 'operational'}
                color="green"
              />

              <StatusItem
                icon={Database}
                label="Database"
                status={systemHealth.db?.status || 'healthy'}
                color="green"
              />

              <StatusItem
                icon={HardDrive}
                label="Storage"
                status={`${systemHealth.storage?.used || 78}% used`}
                color={
                  systemHealth.storage?.used > 90
                    ? 'red'
                    : systemHealth.storage?.used > 70
                    ? 'yellow'
                    : 'green'
                }
              />

            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

/* --------------------------------------------------------------- */
/*                            Components                            */
/* --------------------------------------------------------------- */

const StatCard = ({ icon: Icon, title, value, change, trend, color }) => (
  <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm p-6 hover:shadow-lg transition-all">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-600 dark:text-gray-400">{title}</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
        <p
          className={`text-sm mt-2 flex items-center gap-1 ${
            trend === 'up' ? 'text-green-600' : 'text-red-600'
          }`}
        >
          <TrendingUp className={`h-4 w-4 ${trend !== 'up' && 'rotate-180'}`} />
          {change} from last month
        </p>
      </div>
      <div className={`p-3 rounded-xl bg-gradient-to-br ${color}`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
    </div>
  </div>
);

const ActionLink = ({ to, icon: Icon, label }) => (
  <Link
    to={to}   // ✔ Correct for React Router
    className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-600 transition-all group"
  >
    <Icon className="h-5 w-5 text-gray-600 dark:text-gray-400 group-hover:text-blue-500" />
    <span className="text-sm text-gray-900 dark:text-white">{label}</span>
    <ChevronRight className="h-4 w-4 ml-auto text-gray-400" />
  </Link>
);

const StatusItem = ({ icon: Icon, label, status, color }) => {
  const colorMap = {
    green: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
    yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
    red: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Icon className="h-5 w-5 text-gray-500" />
        <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
      </div>
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colorMap[color]}`}>
        {status}
      </span>
    </div>
  );
};

export default AdminDashboard;
