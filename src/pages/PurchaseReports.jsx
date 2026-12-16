
import axios from "axios";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

import Header from "../header/Header";
import Sidebar from "../header/Sidebar";
import Loader from "../components/Loader";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import ExcelJS from "exceljs";

const PurchaseReports = () => {

  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  // Authentication and layout states
  const [user, setUser] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  // Report period states
  const [period, setPeriod] = useState("monthly");

  const [month, setMonth] = useState(
    new Date().getMonth() + 1
  );

  const [quarter, setQuarter] = useState(
    Math.floor(new Date().getMonth() / 3) + 1
  );

  const [year, setYear] = useState(
    new Date().getFullYear()
  );

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Firebase authentication listener
  useEffect(() => {

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => unsubscribe();

  }, []);

  // Redirect unauthenticated users
  useEffect(() => {

    if (!authLoading && !user) {
      navigate("/login");
    }

  }, [authLoading, user, navigate]);

  // Generate Purchase Report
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
        `${import.meta.env.VITE_API_URL}/api/purchases/reports`,
        {
          params,
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setReportData(response.data);

    } catch (error) {

      console.error(error);

      toast.error(
        error.response?.data?.message ||
        "Failed to generate purchase report."
      );

    } finally {
      setLoading(false);
    }

  };

  // Report period label
  const reportPeriodLabel = (() => {

    if (period === "monthly") {

      const monthName = new Date(
        year,
        month - 1
      ).toLocaleString("en-IN", { month: "long" });

      return `${monthName}, ${year}`;
    }

    if (period === "quarterly") {
      return `Q${quarter}, ${year}`;
    }

    if (period === "yearly") {
      return `${year}`;
    }

    if (period === "custom") {

      const formatDate = (date) =>
        new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

      return `${formatDate(startDate)} - ${formatDate(endDate)}`;
    }

    return "";

  })();


  const exportCSV = () => {
  if (!reportData) {
    toast.error("Please generate a report first.");
    return;
  }

  const rows = [
    [`Purchase Report for ${reportPeriodLabel}`],
    ["Reporting Period", period],
    ["Generated On", new Date().toLocaleDateString("en-IN")],
    [],
    ["Metric", "Value"],
    ["Total Purchases", reportData.totalPurchases],
    ["Total Purchase Value (INR)", reportData.totalPurchaseValue],
    ["Received Purchases", reportData.receivedPurchases],
    ["Received Purchase Value (INR)", reportData.receivedPurchaseValue],
    ["Pending Purchases", reportData.pendingPurchases],
    ["Pending Purchase Value (INR)", reportData.pendingPurchaseValue],
    ["Cancelled Purchases", reportData.cancelledPurchases],
    ["Cancelled Purchase Value (INR)", reportData.cancelledPurchaseValue],
  ];

  const csvContent =
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Purchase_Report.csv";
  link.click();

  URL.revokeObjectURL(url);

  toast.success("Purchase report exported successfully!");
};

const exportPDF = () => {
  if (!reportData) {
    toast.error("Please generate a report first.");
    return;
  }

  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("Inventory & Business Management", 105, 20, {
    align: "center",
  });

  doc.setFontSize(14);
  doc.text(`Purchase Report for ${reportPeriodLabel}`, 14, 32);

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Generated On: ${new Date().toLocaleDateString("en-IN")}`,
    14,
    40
  );

  autoTable(doc, {
    startY: 48,
    head: [["Metric", "Value"]],
    body: [
      ["Reporting Period", reportPeriodLabel],
      ["Total Purchases", reportData.totalPurchases],
      [
        "Total Purchase Value",
        `Rs. ${Number(reportData.totalPurchaseValue).toLocaleString("en-IN")}`,
      ],
      ["Received Purchases", reportData.receivedPurchases],
      [
        "Received Purchase Value",
        `Rs. ${Number(reportData.receivedPurchaseValue).toLocaleString("en-IN")}`,
      ],
      ["Pending Purchases", reportData.pendingPurchases],
      [
        "Pending Purchase Value",
        `Rs. ${Number(reportData.pendingPurchaseValue).toLocaleString("en-IN")}`,
      ],
      ["Cancelled Purchases", reportData.cancelledPurchases],
      [
        "Cancelled Purchase Value",
        `Rs. ${Number(reportData.cancelledPurchaseValue).toLocaleString("en-IN")}`,
      ],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [37, 99, 235],
    },
    styles: {
      fontSize: 11,
      cellPadding: 4,
    },
  });

  doc.save("Purchase_Report.pdf");

  toast.success("Purchase report exported successfully!");
};

const exportExcel = async () => {
  if (!reportData) {
    toast.error("Please generate a report first.");
    return;
  }

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Purchase Report");

  worksheet.mergeCells("A1:B1");
  worksheet.getCell("A1").value = "Inventory & Business Management";
  worksheet.getCell("A1").font = {
    size: 18,
    bold: true,
  };
  worksheet.getCell("A1").alignment = {
    horizontal: "center",
  };

  worksheet.mergeCells("A2:B2");
  worksheet.getCell("A2").value = `Purchase Report for ${reportPeriodLabel}`;
  worksheet.getCell("A2").font = {
    size: 14,
    bold: true,
  };
  worksheet.getCell("A2").alignment = {
    horizontal: "center",
  };

  worksheet.addRow([]);
  worksheet.addRow(["Generated On", new Date().toLocaleDateString("en-IN")]);
  worksheet.addRow(["Reporting Period", reportPeriodLabel]);
  worksheet.addRow([]);

  const headerRow = worksheet.addRow(["Metric", "Value"]);

  headerRow.font = {
    bold: true,
    color: { argb: "FFFFFFFF" },
  };

  headerRow.eachCell((cell) => {
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };
  });

  worksheet.addRows([
    ["Total Purchases", reportData.totalPurchases],
    ["Total Purchase Value", reportData.totalPurchaseValue],
    ["Received Purchases", reportData.receivedPurchases],
    ["Received Purchase Value", reportData.receivedPurchaseValue],
    ["Pending Purchases", reportData.pendingPurchases],
    ["Pending Purchase Value", reportData.pendingPurchaseValue],
    ["Cancelled Purchases", reportData.cancelledPurchases],
    ["Cancelled Purchase Value", reportData.cancelledPurchaseValue],
  ]);

  ["B9", "B11", "B13", "B15"].forEach((cell) => {
    worksheet.getCell(cell).numFmt = '"₹"#,##,##0.00';
  });

  worksheet.columns = [
    { width: 30 },
    { width: 25 },
  ];

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Purchase_Report.xlsx";
  link.click();

  URL.revokeObjectURL(url);

  toast.success("Purchase report exported successfully!");
};

  return (

      <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1">
        <Header />

      <div className="p-6">

        <h1 className="text-2xl font-bold text-gray-800 mb-6">
          Purchase Reports
        </h1>

        {/* Report Filters */}

        <div className="bg-white p-5 rounded-lg shadow mb-6">

          <div className="flex flex-wrap items-end gap-4">

            {/* Report Period */}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Report Period
              </label>

              <select
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value);
                  setReportData(null);
                }}
                className="border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="custom">Custom Date Range</option>
              </select>
            </div>

            {/* Month Dropdown */}

            {period === "monthly" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Month
                </label>

                <select
                  value={month}
                  onChange={(e) => {
                    setMonth(Number(e.target.value));
                    setReportData(null);
                  }}
                  className="border border-gray-300 rounded-md px-3 py-2"
                >
                  {Array.from({ length: 12 }, (_, index) => (
                    <option key={index + 1} value={index + 1}>
                      {new Date(2000, index).toLocaleString("en-IN", {
                        month: "long",
                      })}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Quarter Dropdown */}

            {period === "quarterly" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quarter
                </label>

                <select
                  value={quarter}
                  onChange={(e) => {
                    setQuarter(Number(e.target.value));
                    setReportData(null);
                  }}
                  className="border border-gray-300 rounded-md px-3 py-2"
                >
                  <option value={1}>Q1 (Jan - Mar)</option>
                  <option value={2}>Q2 (Apr - Jun)</option>
                  <option value={3}>Q3 (Jul - Sep)</option>
                  <option value={4}>Q4 (Oct - Dec)</option>
                </select>
              </div>
            )}

            {/* Year Dropdown */}

            {period !== "custom" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Year
                </label>

                <select
                  value={year}
                  onChange={(e) => {
                    setYear(Number(e.target.value));
                    setReportData(null);
                  }}
                  className="border border-gray-300 rounded-md px-3 py-2"
                >
                  {Array.from({ length: 6 }, (_, index) => {

                    const selectedYear =
                      new Date().getFullYear() - index;

                    return (
                      <option key={selectedYear} value={selectedYear}>
                        {selectedYear}
                      </option>
                    );

                  })}
                </select>
              </div>
            )}

            {/* Custom Date Range */}

            {period === "custom" && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Start Date
                  </label>

                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      setReportData(null);
                    }}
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
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      setReportData(null);
                    }}
                    className="border border-gray-300 rounded-md px-3 py-2"
                  />
                </div>
              </>
            )}

            {/* Generate Report Button */}

           <div className="flex flex-wrap gap-2">
  <button
    onClick={handleGenerateReport}
    disabled={loading}
    className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700  mr-7"
  >
    {loading ? "Generating..." : "Generate Report"}
  </button>

  <button
    onClick={exportCSV}
    disabled={!reportData}
    className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
  >
    Export CSV
  </button>

  <button
    onClick={exportPDF}
    disabled={!reportData}
    className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
  >
    Export PDF
  </button>

  <button
    onClick={exportExcel}
    disabled={!reportData}
    className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
  >
    Export Excel
  </button>
</div>

          </div>

        </div>

        {/* Loading Indicator */}

        {loading && (
          <Loader message="Generating Purchase Report..." />
        )}

        {/* Purchase Summary */}

        {reportData && (

          <div className="mt-6">

            <h2 className="text-lg font-semibold text-gray-700 mb-4">
              Purchase Summary — {reportPeriodLabel}
            </h2>

            {/* Summary Cards */}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">

              {/* Total Purchases */}

              <div className="bg-white p-5 rounded-lg shadow">
                <h3 className="text-sm text-gray-500">
                  Total Purchases
                </h3>

                <p className="text-2xl font-bold text-gray-800 mt-2">
                  {reportData.totalPurchases}
                </p>
              </div>

              {/* Total Purchase Value */}

              <div className="bg-white p-5 rounded-lg shadow">
                <h3 className="text-sm text-gray-500">
                  Total Purchase Value
                </h3>

                <p className="text-xl font-bold text-gray-800 mt-2">
                  ₹{reportData.totalPurchaseValue.toLocaleString("en-IN")}
                </p>
              </div>

              {/* Received */}

              <div className="bg-white p-5 rounded-lg shadow">
                <h3 className="text-sm text-green-600">
                  Received
                </h3>

                <p className="text-2xl font-bold text-gray-800 mt-2">
                  {reportData.receivedPurchases}
                </p>

                <p className="text-sm text-gray-500 mt-1">
                  ₹{reportData.receivedPurchaseValue.toLocaleString("en-IN")}
                </p>
              </div>

              {/* Pending */}

              <div className="bg-white p-5 rounded-lg shadow">
                <h3 className="text-sm text-yellow-600">
                  Pending
                </h3>

                <p className="text-2xl font-bold text-gray-800 mt-2">
                  {reportData.pendingPurchases}
                </p>

                <p className="text-sm text-gray-500 mt-1">
                  ₹{reportData.pendingPurchaseValue.toLocaleString("en-IN")}
                </p>
              </div>

              {/* Cancelled */}

              <div className="bg-white p-5 rounded-lg shadow">
                <h3 className="text-sm text-red-600">
                  Cancelled
                </h3>

                <p className="text-2xl font-bold text-gray-800 mt-2">
                  {reportData.cancelledPurchases}
                </p>

                <p className="text-sm text-gray-500 mt-1">
                  ₹{reportData.cancelledPurchaseValue.toLocaleString("en-IN")}
                </p>
              </div>

            </div>

            {/* Empty State */}

            {reportData.totalPurchases === 0 && (
              <div className="bg-white p-6 rounded-lg shadow mt-4 text-center">
                <p className="text-gray-500">
                  No purchases found for the selected period.
                </p>
              </div>
            )}

          </div>

        )}

      </div>

    </div>
    </div>

  );

};

export default PurchaseReports;
