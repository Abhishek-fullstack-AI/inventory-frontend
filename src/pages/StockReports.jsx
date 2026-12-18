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

const StockReports = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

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

  
  const handleGenerateReport = async () => {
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

    setReportData(response.data);

  } catch (error) {
    toast.error(error.response?.data?.message || "Failed to generate stock report.");
  } finally {
    setLoading(false);
  }
};

const exportCSV = () => {
  if (!reportData) {
    toast.error("Please generate a report first.");
    return;
  }

  const reportPeriodLabel =
    period === "monthly"
      ? `${new Date(2000, month - 1).toLocaleString("en-IN", {
          month: "short",
        })}, ${year}`
      : period === "quarterly"
      ? `Q${quarter}, ${year}`
      : period === "yearly"
      ? year
      : `${startDate} to ${endDate}`;

  const rows = [
    ["Inventory & Business Management System"],
    [`Stock Report for ${reportPeriodLabel}`],
    ["Reporting Period", reportPeriodLabel],
    ["Generated On", new Date().toLocaleDateString("en-IN")],
    [],
    ["Metric", "Value"],
    ["Total Stock In", reportData.totalStockIn],
    ["Total Stock Out", reportData.totalStockOut],
    ["Net Stock Movement", reportData.netStockMovement],
    ["Total Movements", reportData.totalMovements],
    [],
    [
      "Date",
      "Product",
      "SKU",
      "Movement",
      "Quantity",
      "Previous Stock",
      "New Stock",
      "Reason",
    ],
    ...reportData.history.map((item) => [
      new Date(item.createdAt).toLocaleDateString("en-IN"),
      item.product?.name || "N/A",
      item.product?.sku || "N/A",
      item.movementType === "in" ? "Stock In" : "Stock Out",
      item.quantity,
      item.previousQuantity,
      item.newQuantity,
      item.reason,
    ]),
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
  link.download = "Stock_Report.csv";
  link.click();

  URL.revokeObjectURL(url);

  toast.success("Stock report exported successfully!");
};

const exportPDF = () => {
  if (!reportData) {
    toast.error("Please generate a report first.");
    return;
  }

  const reportPeriodLabel =
    period === "monthly"
      ? `${new Date(2000, month - 1).toLocaleString("en-IN", {
          month: "short",
        })}, ${year}`
      : period === "quarterly"
      ? `Q${quarter}, ${year}`
      : period === "yearly"
      ? year
      : `${startDate} to ${endDate}`;

  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("Inventory & Business Management", 105, 20, {
    align: "center",
  });

  doc.setFontSize(14);
  doc.text(`Stock Report for ${reportPeriodLabel}`, 14, 32);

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
      ["Total Stock In", reportData.totalStockIn],
      ["Total Stock Out", reportData.totalStockOut],
      ["Net Stock Movement", reportData.netStockMovement],
      ["Total Movements", reportData.totalMovements],
    ],
    theme: "grid",
    headStyles: {
      fillColor: [37, 99, 235],
    },
    styles: {
      fontSize: 10,
      cellPadding: 3,
    },
  });

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 10,
    head: [[
      "Date",
      "Product",
      "SKU",
      "Movement",
      "Quantity",
      "Previous Stock",
      "New Stock",
      "Reason",
    ]],
    body: reportData.history.map((item) => [
      new Date(item.createdAt).toLocaleDateString("en-IN"),
      item.product?.name || "N/A",
      item.product?.sku || "N/A",
      item.movementType === "in" ? "Stock In" : "Stock Out",
      item.quantity,
      item.previousQuantity,
      item.newQuantity,
      item.reason,
    ]),
    theme: "grid",
    headStyles: {
      fillColor: [37, 99, 235],
    },
    styles: {
      fontSize: 8,
      cellPadding: 2,
    },
  });

  doc.save("Stock_Report.pdf");

  toast.success("Stock report exported successfully!");
};

const exportExcel = async () => {
  if (!reportData) {
    toast.error("Please generate a report first.");
    return;
  }

  const reportPeriodLabel =
    period === "monthly"
      ? `${new Date(2000, month - 1).toLocaleString("en-IN", {
          month: "short",
        })}, ${year}`
      : period === "quarterly"
      ? `Q${quarter}, ${year}`
      : period === "yearly"
      ? year
      : `${startDate} to ${endDate}`;

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Stock Report");

  worksheet.mergeCells("A1:H1");
  worksheet.getCell("A1").value = "Inventory & Business Management";
  worksheet.getCell("A1").font = {
    bold: true,
    size: 16,
  };
  worksheet.getCell("A1").alignment = {
    horizontal: "center",
  };

  worksheet.mergeCells("A2:H2");
  worksheet.getCell("A2").value = `Stock Report for ${reportPeriodLabel}`;
  worksheet.getCell("A2").font = {
    bold: true,
    size: 13,
  };

  worksheet.addRow([]);
  worksheet.addRow(["Generated On", new Date().toLocaleDateString("en-IN")]);
  worksheet.addRow(["Reporting Period", reportPeriodLabel]);
  worksheet.addRow([]);

  const summaryHeader = worksheet.addRow(["Metric", "Value"]);

  summaryHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
  summaryHeader.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };

  worksheet.addRows([
    ["Total Stock In", reportData.totalStockIn],
    ["Total Stock Out", reportData.totalStockOut],
    ["Net Stock Movement", reportData.netStockMovement],
    ["Total Movements", reportData.totalMovements],
  ]);

  worksheet.addRow([]);

  const historyHeader = worksheet.addRow([
    "Date",
    "Product",
    "SKU",
    "Movement",
    "Quantity",
    "Previous Stock",
    "New Stock",
    "Reason",
  ]);

  historyHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
  historyHeader.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };

  reportData.history.forEach((item) => {
    worksheet.addRow([
      new Date(item.createdAt).toLocaleDateString("en-IN"),
      item.product?.name || "N/A",
      item.product?.sku || "N/A",
      item.movementType === "in" ? "Stock In" : "Stock Out",
      item.quantity,
      item.previousQuantity,
      item.newQuantity,
      item.reason,
    ]);
  });

  worksheet.columns = [
    { width: 18 },
    { width: 38 },
    { width: 18 },
    { width: 16 },
    { width: 14 },
    { width: 18 },
    { width: 16 },
    { width: 28 },
  ];

  worksheet.views = [{ state: "frozen", ySplit: historyHeader.number }];

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Stock_Report.xlsx";
  link.click();

  URL.revokeObjectURL(url);

  toast.success("Stock report exported successfully!");
};

  return (
  <div className="flex min-h-screen bg-gray-100">
    <Sidebar />

    <div className="flex-1">
      <Header />

       <div className="p-6">
      
        

        <h1 className="text-2xl font-bold mb-6">
          Stock Reports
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

     {reportData && (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Total Stock In</h3>
      <p className="text-2xl font-bold text-green-600 mt-2">
        {reportData.totalStockIn.toLocaleString("en-IN")}
      </p>
    </div>

    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Total Stock Out</h3>
      <p className="text-2xl font-bold text-red-600 mt-2">
        {reportData.totalStockOut.toLocaleString("en-IN")}
      </p>
    </div>

    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Net Stock Movement</h3>
      <p className="text-2xl font-bold mt-2">
        {reportData.netStockMovement.toLocaleString("en-IN")}
      </p>
    </div>

    <div className="bg-white p-5 rounded-lg shadow">
      <h3 className="text-gray-500 text-sm">Total Movements</h3>
      <p className="text-2xl font-bold text-blue-600 mt-2">
        {reportData.totalMovements.toLocaleString("en-IN")}
      </p>
    </div>
  </div>
)}

     {loading && <Loader message="Generating Stock Report..." />}
  {reportData && (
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
          {reportData.history.length > 0 ? (
            reportData.history.map((item) => (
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


</div>

  </div>
);
};

export default StockReports;