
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

const CustomerReports = () => {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);

  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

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

  // Firebase authentication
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

  // Reporting period label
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

  // Generate Customer Report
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
        `${import.meta.env.VITE_API_URL}/api/customers/reports`,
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
        "Failed to generate customer report."
      );
    } finally {
      setLoading(false);
    }
  };

  // CSV Export
  const exportCSV = () => {
    if (!reportData) {
      toast.error("Please generate a report first.");
      return;
    }

    const rows = [
      ["Inventory & Business Management System"],
      [`Customer Report for ${reportPeriodLabel}`],
      ["Reporting Period", reportPeriodLabel],
      ["Generated On", new Date().toLocaleDateString("en-IN")],
      [],
      ["CUSTOMER SUMMARY"],
      ["Total Customers", reportData.totalCustomers],
      ["Total Orders", reportData.totalOrders],
      ["Total Purchase Value (INR)", reportData.totalPurchaseValue],
      [],
      ["TOP CUSTOMERS BY PURCHASE VALUE"],
      ["Rank", "Customer", "Email", "Phone", "Total Orders", "Purchase Value (INR)"],
      ...reportData.topCustomers.map((item) => [
        item.rank,
        item.customer?.name || "N/A",
        item.customer?.email || "N/A",
        item.customer?.phone || "N/A",
        item.totalOrders,
        item.totalPurchaseValue,
      ]),
      [],
      ["CUSTOMER PURCHASE HISTORY"],
      [
        "Sale ID",
        "Date",
        "Customer",
        "Products",
        "Total Quantity",
        "Order Value (INR)",
      ],
      ...reportData.purchaseHistory.map((sale) => [
        sale.saleId,
        new Date(sale.saleDate).toLocaleDateString("en-IN"),
        sale.customer?.name || "N/A",
        sale.products
          .map((item) => item.product?.name || "N/A")
          .join("; "),
        sale.products.reduce(
          (total, item) => total + item.quantity,
          0
        ),
        sale.totalAmount,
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
    link.download = "Customer_Report.csv";
    link.click();

    URL.revokeObjectURL(url);

    toast.success("Customer report exported successfully!");
  };

  // PDF Export
  const exportPDF = () => {
    if (!reportData) {
      toast.error("Please generate a report first.");
      return;
    }

    const doc = new jsPDF("landscape");

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");

    doc.text("Inventory & Business Management System", 148, 18, {
      align: "center",
    });

    doc.setFontSize(14);
    doc.text(`Customer Report for ${reportPeriodLabel}`, 14, 30);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");

    doc.text(
      `Generated On: ${new Date().toLocaleDateString("en-IN")}`,
      14,
      38
    );

    autoTable(doc, {
      startY: 45,
      head: [["Metric", "Value"]],
      body: [
        ["Reporting Period", reportPeriodLabel],
        ["Total Customers", reportData.totalCustomers],
        ["Total Orders", reportData.totalOrders],
        [
          "Total Purchase Value",
          `Rs. ${Number(reportData.totalPurchaseValue).toLocaleString("en-IN")}`,
        ],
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

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");

    doc.text(
      "Top Customers by Purchase Value",
      14,
      doc.lastAutoTable.finalY + 12
    );

    autoTable(doc, {
      startY: doc.lastAutoTable.finalY + 16,
      head: [[
        "Rank",
        "Customer",
        "Email",
        "Phone",
        "Orders",
        "Purchase Value",
      ]],
      body: reportData.topCustomers.map((item) => [
        item.rank,
        item.customer?.name || "N/A",
        item.customer?.email || "N/A",
        item.customer?.phone || "N/A",
        item.totalOrders,
        `Rs. ${Number(item.totalPurchaseValue).toLocaleString("en-IN")}`,
      ]),
      theme: "grid",
      headStyles: {
        fillColor: [37, 99, 235],
      },
      styles: {
        fontSize: 8,
        cellPadding: 3,
      },
    });

    doc.addPage();

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");

    doc.text("Customer Purchase History", 14, 18);

    autoTable(doc, {
      startY: 25,
      head: [[
        "Sale ID",
        "Date",
        "Customer",
        "Products",
        "Total Qty",
        "Order Value",
      ]],
      body: reportData.purchaseHistory.map((sale) => [
        String(sale.saleId).slice(-8),
        new Date(sale.saleDate).toLocaleDateString("en-IN"),
        sale.customer?.name || "N/A",
        sale.products
          .map((item) =>
            `${item.product?.name || "N/A"} (${item.quantity})`
          )
          .join(", "),
        sale.products.reduce(
          (total, item) => total + item.quantity,
          0
        ),
        `Rs. ${Number(sale.totalAmount).toLocaleString("en-IN")}`,
      ]),
      theme: "grid",
      headStyles: {
        fillColor: [37, 99, 235],
      },
      styles: {
        fontSize: 8,
        cellPadding: 3,
      },
    });

    doc.save("Customer_Report.pdf");

    toast.success("Customer report exported successfully!");
  };

  // Excel Export
  const exportExcel = async () => {
    if (!reportData) {
      toast.error("Please generate a report first.");
      return;
    }

    const workbook = new ExcelJS.Workbook();

    const worksheet = workbook.addWorksheet("Customer Report");

    worksheet.mergeCells("A1:F1");
    worksheet.getCell("A1").value =
      "Inventory & Business Management System";

    worksheet.getCell("A1").font = {
      bold: true,
      size: 16,
    };

    worksheet.getCell("A1").alignment = {
      horizontal: "center",
    };

    worksheet.mergeCells("A2:F2");
    worksheet.getCell("A2").value =
      `Customer Report for ${reportPeriodLabel}`;

    worksheet.getCell("A2").font = {
      bold: true,
      size: 13,
    };

    worksheet.addRow([]);
    worksheet.addRow([
      "Generated On",
      new Date().toLocaleDateString("en-IN"),
    ]);

    worksheet.addRow([
      "Reporting Period",
      reportPeriodLabel,
    ]);

    worksheet.addRow([]);

    const summaryHeader = worksheet.addRow([
      "Customer Summary",
      "Value",
    ]);

    summaryHeader.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    summaryHeader.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2563EB" },
      };
    });

    worksheet.addRows([
      ["Total Customers", reportData.totalCustomers],
      ["Total Orders", reportData.totalOrders],
      ["Total Purchase Value", reportData.totalPurchaseValue],
    ]);

   worksheet.getCell("B10").numFmt = '"₹"#,##,##0.00';  //indian numbering format

    worksheet.addRow([]);

    const topHeader = worksheet.addRow([
      "TOP CUSTOMERS BY PURCHASE VALUE",
    ]);

    topHeader.font = { bold: true, size: 12 };

    const customerHeader = worksheet.addRow([
      "Rank",
      "Customer",
      "Email",
      "Phone",
      "Total Orders",
      "Purchase Value",
    ]);

    customerHeader.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    customerHeader.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2563EB" },
      };
    });

    reportData.topCustomers.forEach((item) => {
      worksheet.addRow([
        item.rank,
        item.customer?.name || "N/A",
        item.customer?.email || "N/A",
        item.customer?.phone || "N/A",
        item.totalOrders,
        item.totalPurchaseValue,
      ]);
    });

    worksheet.addRow([]);
    worksheet.addRow([]);

    const historyTitle = worksheet.addRow([
      "CUSTOMER PURCHASE HISTORY",
    ]);

    historyTitle.font = { bold: true, size: 12 };

    const historyHeader = worksheet.addRow([
      "Sale ID",
      "Date",
      "Customer",
      "Products",
      "Total Quantity",
      "Order Value",
    ]);

    historyHeader.font = {
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    historyHeader.eachCell((cell) => {
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF2563EB" },
      };
    });

    reportData.purchaseHistory.forEach((sale) => {
      worksheet.addRow([
        String(sale.saleId),
        new Date(sale.saleDate).toLocaleDateString("en-IN"),
        sale.customer?.name || "N/A",
        sale.products
          .map((item) =>
            `${item.product?.name || "N/A"} (${item.quantity})`
          )
          .join(", "),
        sale.products.reduce(
          (total, item) => total + item.quantity,
          0
        ),
        sale.totalAmount,
      ]);
    });

    worksheet.columns = [
      { width: 16 },
      { width: 25 },
      { width: 35 },
      { width: 18 },
      { width: 18 },
      { width: 22 },
    ];

    // Indian currency format for purchase values.
    worksheet.getColumn(6).numFmt = '"₹"#,##,##0.00';

    const buffer = await workbook.xlsx.writeBuffer();

    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "Customer_Report.xlsx";
    link.click();

    URL.revokeObjectURL(url);

    toast.success("Customer report exported successfully!");
  };

  if (authLoading) {
    return <Loader message="Loading..." />;
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1">
        <Header />

        <div className="p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">
            Customer Reports
          </h1>

          {/* Report Filters */}
          <div className="bg-white p-5 rounded-lg shadow mb-6">
            <div className="flex flex-wrap items-end gap-4">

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

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleGenerateReport}
                  disabled={loading}
                  className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700 mr-7"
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

          {loading && (
            <Loader message="Generating Customer Report..." />
          )}

          {/* Customer Report */}
          {reportData && (
            <div className="mt-6">

              <h2 className="text-lg font-semibold text-gray-700 mb-4">
                Customer Summary — {reportPeriodLabel}
              </h2>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

                <div className="bg-white p-5 rounded-lg shadow">
                  <h3 className="text-sm text-gray-500">
                    Total Customers
                  </h3>

                  <p className="text-2xl font-bold text-gray-800 mt-2">
                    {reportData.totalCustomers}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-lg shadow">
                  <h3 className="text-sm text-gray-500">
                    Total Orders
                  </h3>

                  <p className="text-2xl font-bold text-gray-800 mt-2">
                    {reportData.totalOrders}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-lg shadow">
                  <h3 className="text-sm text-gray-500">
                    Total Purchase Value
                  </h3>

                  <p className="text-xl font-bold text-gray-800 mt-2">
                    ₹{Number(reportData.totalPurchaseValue).toLocaleString("en-IN")}
                  </p>
                </div>

              </div>

              {/* Top Customers */}
              <div className="bg-white p-5 rounded-lg shadow mt-6">
                <h2 className="text-lg font-semibold text-gray-700 mb-4">
                  Top Customers by Purchase Value
                </h2>

                {reportData.topCustomers.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No customer purchases found for the selected period.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="p-3 text-left">Rank</th>
                          <th className="p-3 text-left">Customer</th>
                          <th className="p-3 text-left">Email</th>
                          <th className="p-3 text-left">Phone</th>
                          <th className="p-3 text-center">Total Orders</th>
                          <th className="p-3 text-right">Purchase Value</th>
                        </tr>
                      </thead>

                      <tbody>
                        {reportData.topCustomers.map((item) => (
                          <tr
                            key={item.customer._id}
                            className="border-b hover:bg-gray-50"
                          >
                            <td className="p-3">{item.rank}</td>
                            <td className="p-3 font-medium">
                              {item.customer?.name || "N/A"}
                            </td>
                            <td className="p-3">
                              {item.customer?.email || "N/A"}
                            </td>
                            <td className="p-3">
                              {item.customer?.phone || "N/A"}
                            </td>
                            <td className="p-3 text-center">
                              {item.totalOrders}
                            </td>
                            <td className="p-3 text-right font-semibold">
                              ₹{Number(item.totalPurchaseValue).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Customer Purchase History */}
              <div className="bg-white p-5 rounded-lg shadow mt-6">
                <h2 className="text-lg font-semibold text-gray-700 mb-4">
                  Customer Purchase History
                </h2>

                {reportData.purchaseHistory.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">
                    No purchase history found for the selected period.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-gray-100">
                        <tr>
                          <th className="p-3 text-left">Sale ID</th>
                          <th className="p-3 text-left">Date</th>
                          <th className="p-3 text-left">Customer</th>
                          <th className="p-3 text-left">Products</th>
                          <th className="p-3 text-center">Total Quantity</th>
                          <th className="p-3 text-right">Order Value</th>
                        </tr>
                      </thead>

                      <tbody>
                        {reportData.purchaseHistory.map((sale) => (
                          <tr
                            key={sale.saleId}
                            className="border-b hover:bg-gray-50"
                          >
                            <td className="p-3">
                              {String(sale.saleId).slice(-8)}
                            </td>

                            <td className="p-3">
                              {new Date(sale.saleDate).toLocaleDateString("en-IN")}
                            </td>

                            <td className="p-3 font-medium">
                              {sale.customer?.name || "N/A"}
                            </td>

                            <td className="p-3">
                              {sale.products.map((item, index) => (
                                <div key={index}>
                                  {item.product?.name || "N/A"} × {item.quantity}
                                </div>
                              ))}
                            </td>

                            <td className="p-3 text-center">
                              {sale.products.reduce(
                                (total, item) => total + item.quantity,
                                0
                              )}
                            </td>

                            <td className="p-3 text-right font-semibold">
                              ₹{Number(sale.totalAmount).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerReports;
