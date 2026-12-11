import axios from "axios";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import Header from "../header/Header";
import Sidebar from "../header/Sidebar";
import Loader from "../components/Loader";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

const SalesReports = () => {

  const navigate = useNavigate();

 const [user, setUser] = useState(null);
 const [period, setPeriod] = useState("monthly");  
 const [year, setYear] = useState(new Date().getFullYear());
 const [month, setMonth] = useState(new Date().getMonth() + 1);
 const [quarter, setQuarter] = useState(
  Math.floor(new Date().getMonth() / 3) + 1);

 const [startDate, setStartDate] = useState("");
 const [endDate, setEndDate] = useState("");

 //We need a state variable to store the data returned by our backend API.
 //Once we ftech the report it will hold the response containing 
 //Total Sales
 //Total Revenue
 //Total COGS
 //Gross Profit
 //Gross Profit Margin

 const [reportData, setReportData] = useState(null);
 const [loading, setLoading] = useState(false);

 useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
    if (!currentUser) {
      navigate("/login");
    } else {
      setUser(currentUser);
    }
  });

  return () => unsubscribe();
}, [navigate]);


 const handleGenerateReport = async () => {

  if (!user) {
      toast.error("Please log in to generate a report.");
      return;
}

   if (period === "custom" && (!startDate || !endDate)) {
      toast.error("Please select both start date and end date.");
      return;
  }

  if (period === "custom" && startDate > endDate) {
      toast.error("Start date cannot be later than end date.");
      return;
}

  setLoading(true);

  try {

    //obtain the Firebase Authentication for the current logged-in user

    const token = await user.getIdToken();  

    const params = { period };

    if (period === "monthly") {
        params.month = month;
        params.year = year;
}

   if (period === "quarterly") {
        params.quarter = quarter;
        params.year = year;
}

   if (period === "yearly") {
        params.year = year;
}

  if (period === "custom") {
        params.startDate = startDate;
        params.endDate = endDate;
}

 const response = await axios.get(
  `${import.meta.env.VITE_API_URL}/api/sales/reports`,
  {
    params,
    headers: {
      Authorization: `Bearer ${token}`,
    },
  }
);

 setReportData(response.data);

} catch (error) {

  toast.error(
  error.response?.data?.message || "Failed to generate sales report."
);

} finally {
  setLoading(false);
}

};

//create chartData object with those figures

const chartData = reportData
  ? [
      {
        name: "Sales",
        Revenue: reportData.totalRevenue,
        COGS: reportData.totalCOGS,
        "Gross Profit": reportData.grossProfit,
      },
    ]
  : [];

  return (
    
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1">
        <Header />

        <main className="p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">
            Sales Reports
          </h1>

          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <label className="block text-gray-700 font-semibold mb-2">
              Report Period
            </label>

            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-2 w-full md:w-64"
            >
              <option value="monthly">Monthly</option>
              <option value="quarterly">Quarterly</option>
              <option value="yearly">Yearly</option>
              <option value="custom">Custom Date Range</option>
            </select>

              {period !== "custom" && (
                <div className="flex flex-wrap gap-4 mt-4">

                  {period === "monthly" && (
                    <div>
                      {/* Month dropdown will go here */}

                      <label className="block text-gray-700 font-semibold mb-2">
  Month
</label>

<select
  value={month}
  onChange={(e) => setMonth(Number(e.target.value))}
  className="border border-gray-300 rounded-md px-3 py-2 w-64"
>
  {[
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ].map((monthName, index) => (
    <option key={monthName} value={index + 1}>
      {monthName}
    </option>
  ))}
</select>
                    </div>
                  )}

                  {period === "quarterly" && (
  <div>
    <label className="block text-gray-700 font-semibold mb-2">
      Quarter
    </label>

    <select
      value={quarter}
      onChange={(e) => setQuarter(Number(e.target.value))}
      className="border border-gray-300 rounded-md px-3 py-2 w-64"
    >
      <option value={1}>Q1 (January - March)</option>
      <option value={2}>Q2 (April - June)</option>
      <option value={3}>Q3 (July - September)</option>
      <option value={4}>Q4 (October - December)</option>
    </select>
  </div>
)}

                  <div>
                    <div>
  <label className="block text-gray-700 font-semibold mb-2">
    Year
  </label>

  <select
    value={year}
    onChange={(e) => setYear(Number(e.target.value))}
    className="border border-gray-300 rounded-md px-3 py-2 w-64"
  >
    {Array.from(
      { length: 5 },
      (_, index) => new Date().getFullYear() - index
    ).map((y) => (
      <option key={y} value={y}>
        {y}
      </option>
    ))}
  </select>
</div>
                  </div>

                </div>
)}


              {period === "custom" && (
            <div className="flex flex-wrap gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2"
                />
              </div>
            </div>
)}


              <div className="mt-6">
                <button
                  className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700"
                  onClick={handleGenerateReport}
                >
                  Generate Report
                </button>
              </div>
         
{reportData && (
  <>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
             
             <div className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-gray-500 font-medium">
                  Total Sales
                </h3>

                <p className="text-2xl font-bold text-gray-800 mt-2">
                  {reportData.totalSales}
                </p>
              </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h3 className="text-gray-500 font-medium">
                Total Revenue
              </h3>

              <p className="text-2xl font-bold text-gray-800 mt-2">
                ₹{reportData.totalRevenue.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-gray-500 font-medium">
              Total COGS
            </h3>

            <p className="text-2xl font-bold text-gray-800 mt-2">
              ₹{reportData.totalCOGS.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-gray-500 font-medium">
              Gross Profit
            </h3>

            <p className="text-2xl font-bold text-green-600 mt-2">
              ₹{reportData.grossProfit.toLocaleString("en-IN")}
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-gray-500 font-medium">
              Gross Profit Margin
            </h3>

            <p className="text-2xl font-bold text-blue-600 mt-2">
              {reportData.grossProfitMargin}%
            </p>
          </div>
          </div> 

   <div className="mt-8 bg-white p-6 rounded-lg shadow ">
        <h2 className="text-xl font-semibold mb-6">
          Revenue vs COGS vs Gross Profit
        </h2>

        <div className="w-full h-96 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
         {/*  <Tooltip />
        <Legend
            payload={[
              { value: "Revenue", type: "rect", color: "#2563eb" },
              { value: "COGS", type: "rect", color: "#f97316" },
              { value: "Gross Profit", type: "rect", color: "#16a34a" },
            ]}
/>*/}
         
         <Tooltip
  itemSorter={(item) => {
    const order = ["Revenue", "COGS", "Gross Profit"];
    return order.indexOf(item.dataKey);
  }}
  formatter={(value) => `₹${Number(value).toLocaleString("en-IN")}`}
/>
          <Legend
            content={() => (
              <div className="flex justify-center gap-6 mt-3 flex-wrap">
                <span>
                  <span className="inline-block w-3 h-3 bg-blue-600 mr-2"></span>
                  Revenue
                </span>

                <span>
                  <span className="inline-block w-3 h-3 bg-orange-500 mr-2"></span>
                  COGS
                </span>

                <span>
                  <span className="inline-block w-3 h-3 bg-green-600 mr-2"></span>
                  Gross Profit
                </span>
              </div>
  )}
/>

          <Bar dataKey="Revenue" fill="#2563eb" />
          <Bar dataKey="COGS" fill="#f97316" />
          <Bar dataKey="Gross Profit" fill="#16a34a" />
        </BarChart>
       </ResponsiveContainer>
  </div>
  </div>
</>

)}
</div>
        </main>
{loading && <Loader message="Generating Report..." />}

      </div>
      
    </div>

    


  );
};

export default SalesReports;