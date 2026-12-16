import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import Header from "../header/Header";
import Sidebar from "../header/Sidebar";
import { toast } from "react-toastify";

const Reports = () => {
  const navigate = useNavigate();

  const reports = [
    {
      title: "Sales Reports",
      description: "View sales, revenue, and customer-wise sales information.",
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Purchase Reports",
      description: "View purchase records, pending purchases, and supplier details.",
      color: "bg-green-100 text-green-700",
    },
    {
      title: "Stock Reports",
      description: "View current stock levels, low-stock items, and stock movements.",
      color: "bg-orange-100 text-orange-700",
    },
    {
      title: "Product Reports",
      description: "View product quantities, stock values, and category information.",
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Customer Reports",
      description: "View customer-wise sales history and spending information.",
      color: "bg-pink-100 text-pink-700",
    },
  ];

  const ViewReport=(title)=>{

     switch (title) {

  case "Sales Reports":
    navigate('/reports/sales-reports');
    break;

  case "Purchase Reports":
    navigate('/reports/purchase-reports');
    break;

  case "Stock Reports":
    navigate('/reports/stock-reports');
    break;

  default:
    toast.info("This report will be available soon.");
}
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1">
        <Header />

        <main className="p-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-6">
            Reports Management
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {reports.map((report, index) => (
              <div
                key={index}
                className="bg-white p-6 rounded-lg shadow-md"
              >
                <h2 className={`inline-block px-3 py-1 rounded-md font-semibold ${report.color}`}>
                  {report.title}
                </h2>

                <p className="text-gray-600 mt-4 mb-6">
                  {report.description}
                </p>

                <button
                  onClick={() => ViewReport(report.title)}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                >
                  View Report
                </button>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Reports;
