import axios from "axios";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import Header from "../header/Header";
import Sidebar from "../header/Sidebar";
import Loader from "../components/Loader";

const StockReports = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState(null);

  const [period, setPeriod] = useState("monthly");
const [month, setMonth] = useState(new Date().getMonth() + 1);
const [quarter, setQuarter] = useState(
  Math.floor(new Date().getMonth() / 3) + 1
);
const [year, setYear] = useState(new Date().getFullYear());
const [startDate, setStartDate] = useState("");
const [endDate, setEndDate] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
    if (currentUser) {
      setUser(currentUser);
    } else {
      navigate("/");
    }
  });


  return () => unsubscribe();
}, [navigate]);

  
  const generateReport = async () => {
  if (period === "custom" && (!startDate || !endDate)) {
    toast.error("Please select both start and end dates.");
    return;
  }

  if (period === "custom" && new Date(startDate) > new Date(endDate)) {
    toast.error("Start date cannot be after end date.");
    return;
  }

  try {
    setLoading(true);

    const token = await user.getIdToken();

    const params = {
      period,
      year,
      ...(period === "monthly" && { month }),
      ...(period === "quarterly" && { quarter }),
      ...(period === "custom" && { startDate, endDate }),
    };

    const response = await axios.get(
      `${import.meta.env.VITE_API_URL}/api/products/stock-reports`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params,
      }
    );

    setReport(response.data);
  } catch (error) {
    toast.error(error.response?.data?.message || "Failed to generate stock report.");
  } finally {
    setLoading(false);
  }
};

  return (
  <div className="flex min-h-screen bg-gray-100">
    <Sidebar />

    <div className="flex-1">
      <Header />

      <main className="p-6">
        {loading && <Loader message="Generating Stock Report..." />}

        <h1 className="text-2xl font-bold mb-6">
          Stock Reports
        </h1>

        <div className="bg-white p-6 rounded-lg shadow mb-6">
  <div className="mb-4">
    <label className="block text-sm font-medium mb-2">
      Report Period
    </label>

    <select
      value={period}
      onChange={(e) => {
        setPeriod(e.target.value);
        setReport(null);
      }}
      className="border rounded-md p-2 w-full md:w-64"
    >
      <option value="monthly">Monthly</option>
      <option value="quarterly">Quarterly</option>
      <option value="yearly">Yearly</option>
      <option value="custom">Custom Date Range</option>
    </select>
  </div>

  {report && (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Total Stock In</h3>
      <p className="text-2xl font-bold text-green-600 mt-2">
        {report.totalStockIn.toLocaleString("en-IN")}
      </p>
    </div>

    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Total Stock Out</h3>
      <p className="text-2xl font-bold text-red-600 mt-2">
        {report.totalStockOut.toLocaleString("en-IN")}
      </p>
    </div>

    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Net Stock Movement</h3>
      <p className="text-2xl font-bold mt-2">
        {report.netStockMovement.toLocaleString("en-IN")}
      </p>
    </div>

    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Total Movements</h3>
      <p className="text-2xl font-bold text-blue-600 mt-2">
        {report.totalMovements.toLocaleString("en-IN")}
      </p>
    </div>
  </div>
)}
  {report && (
  <div className="bg-white rounded-lg shadow p-6">
    <h2 className="text-lg font-semibold mb-4">
  Stock Movement Details for{" "}
  {period === "monthly"
    ? `${new Date(2000, month - 1).toLocaleString("en-US", {
        month: "short",
      })}, ${year}`
    : period === "quarterly"
    ? `Q${quarter}, ${year}`
    : period === "yearly"
    ? year
    : `${startDate} to ${endDate}`}
</h2>

    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-3">Date</th>
            <th className="p-3">Product</th>
            <th className="p-3">SKU</th>
            <th className="p-3">Movement</th>
            <th className="p-3">Quantity</th>
            <th className="p-3">Previous Stock</th>
            <th className="p-3">New Stock</th>
            <th className="p-3">Reason</th>
          </tr>
        </thead>

        <tbody>
          {report.history.length > 0 ? (
            report.history.map((item) => (
              <tr key={item._id} className="border-b">
                <td className="p-3">
                  {new Date(item.createdAt).toLocaleDateString("en-IN")}
                </td>

                <td className="p-3">
                  {item.product?.name || "N/A"}
                </td>

                <td className="p-3">
                  {item.product?.sku || "N/A"}
                </td>

                <td className="p-3">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${
                      item.movementType === "in"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.movementType === "in" ? "Stock In" : "Stock Out"}
                  </span>
                </td>

                <td className="p-3">
                  {item.quantity.toLocaleString("en-IN")}
                </td>

                <td className="p-3">
                  {item.previousQuantity.toLocaleString("en-IN")}
                </td>

                <td className="p-3">
                  {item.newQuantity.toLocaleString("en-IN")}
                </td>

                <td className="p-3">{item.reason}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan="8" className="text-center p-6 text-gray-500">
                No stock movements found for this period.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
)}
</div>

{period === "monthly" && (
  <div className="mb-4">
    <label className="block text-sm font-medium mb-2">
      Select Month
    </label>

    <select
      value={month}
      onChange={(e) => {
        setMonth(Number(e.target.value));
        setReport(null);
      }}
      className="border rounded-md p-2 w-full md:w-64"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <option key={i + 1} value={i + 1}>
          {new Date(2000, i).toLocaleString("en-US", {
            month: "long",
          })}
        </option>
      ))}
    </select>
  </div>
)}
{period === "quarterly" && (
  <div className="mb-4">
    <label className="block text-sm font-medium mb-2">
      Select Quarter
    </label>

    <select
      value={quarter}
      onChange={(e) => {
        setQuarter(Number(e.target.value));
        setReport(null);
      }}
      className="border rounded-md p-2 w-full md:w-64"
    >
      <option value={1}>Q1 (January - March)</option>
      <option value={2}>Q2 (April - June)</option>
      <option value={3}>Q3 (July - September)</option>
      <option value={4}>Q4 (October - December)</option>
    </select>
  </div>
)}
{period === "custom" && (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
    <div>
      <label className="block text-sm font-medium mb-2">
        Start Date
      </label>

      <input
        type="date"
        value={startDate}
        onChange={(e) => {
          setStartDate(e.target.value);
          setReport(null);
        }}
        className="border rounded-md p-2 w-full"
      />
    </div>

    <div>
      <label className="block text-sm font-medium mb-2">
        End Date
      </label>

      <input
        type="date"
        value={endDate}
        onChange={(e) => {
          setEndDate(e.target.value);
          setReport(null);
        }}
        className="border rounded-md p-2 w-full"
      />
    </div>
  </div>
)}
{period !== "custom" && (
  <div className="mb-4">
    <label className="block text-sm font-medium mb-2">
      Select Year
    </label>

    <select
      value={year}
      onChange={(e) => {
        setYear(Number(e.target.value));
        setReport(null);
      }}
      className="border rounded-md p-2 w-full md:w-64"
    >
      {Array.from({ length: 6 }, (_, i) => {
        const yearOption = new Date().getFullYear() - i;

        return (
          <option key={yearOption} value={yearOption}>
            {yearOption}
          </option>
        );
      })}
    </select>
  </div>
)}
<button
  onClick={generateReport}
  disabled={loading || !user}
  className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50"
>
  Generate Report
</button>
      </main>
    </div>
  </div>
);
};

export default StockReports;