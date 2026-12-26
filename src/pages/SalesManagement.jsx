
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";

import { auth } from "../firebase";
import Header from "../header/Header";
import Sidebar from "../header/Sidebar";
import Loader from "../components/Loader";
import { toast } from "react-toastify";
import jsPDF from "jspdf";   //jsPDF creates the PDF.
import autoTable from "jspdf-autotable";   //autoTable creates the sales table inside it.
import ExcelJS from "exceljs";

const SalesManagement = () => {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [sales, setSales] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const salesPerPage = 5;

  const [searchCustomer, setSearchCustomer] = useState("");
const [fromDate, setFromDate] = useState("");
const [toDate, setToDate] = useState("");

  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);

 
  const [selectedSale, setSelectedSale] = useState(null);  
 
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [saleItems, setSaleItems] = useState([]);

  // Calculates the total sale amount.
  const totalAmount = saleItems.reduce(
    (total, item) => total + item.subtotal,
    0
  );


  const canViewSales =
      user?.isAdmin ||
      ["Sales", "Accounts", "Management"].includes(user?.department);

const canCreateSale =
  user?.isAdmin ||
  user?.department === "Sales";

  // Adds a product to the sale.
  const handleAddProduct = () => {
    if (!selectedProduct || !quantity || sellingPrice === "") {
      toast.error("Please select a product and enter quantity and selling price");
      return;
    }

    const saleQuantity = Number(quantity);
    const price = Number(sellingPrice);

    if (!Number.isInteger(saleQuantity) || saleQuantity <= 0) {
      toast.error("Quantity must be a positive whole number");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      toast.error("Please enter a valid selling price");
      return;
    }

    const product = products.find(
      (item) => item._id === selectedProduct
    );

    if (!product) {
      toast.error("Product not found");
      return;
    }
    
    if (saleQuantity > product.quantity) {
      toast.error(<span>Only {product.quantity} units of <strong>{product.name}</strong> are available in stock.</span>);
      return;
    }

    const existingItem = saleItems.find(
      (item) => item.product === selectedProduct
    );

    if (existingItem) {
      toast.error("This product has already been added");
      return;
    }

    const subtotal = saleQuantity * price;

    setSaleItems((prev) => [
      ...prev,
      {
        product: selectedProduct,
        name: product.name,
        sku: product.sku,
        availableStock: product.quantity,
        quantity: saleQuantity,
        sellingPrice: price,
        subtotal,
      },
    ]);

    setSelectedProduct("");
    setQuantity("");
    setSellingPrice("");
  };

  // Creates a new sale.
  const handleCreateSale = async () => {
    if (!selectedCustomer) {
      toast.error("Please select a customer");
      return;
    }

    if (saleItems.length === 0) {
      toast.error("Please add at least one product");
      return;
    }

    try {
      const token = await auth.currentUser.getIdToken();

      //console.log(token);

      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/sales`,
        {
          customer: selectedCustomer,
          products: saleItems.map((item) => ({
            product: item.product,
            quantity: item.quantity,
            sellingPrice: item.sellingPrice,
          })),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const newSale = response.data.sale || response.data;

      setSales((prev) => [newSale, ...prev]);

      setCurrentPage(1);

      // Update available product quantities in the frontend.
      setProducts((prev) =>
        prev.map((product) => {
          const soldItem = saleItems.find(
            (item) => item.product === product._id
          );

          return soldItem
            ? {
                ...product,
                quantity: product.quantity - soldItem.quantity,
              }
            : product;
        })
      );

      setSelectedCustomer("");
      setSaleItems([]);

      toast.success("Sale created successfully");
    } catch (error) {
      console.error("Error creating sale:", error);

      toast.error(
        error.response?.data?.message || "Failed to create sale"
      );
    }
  };

  // Export CSV 

  const handleExportCSV = () => {

  if (filteredSales.length === 0) {
    toast.error("No sales records available to export.");
    return;
  }

  const headers = [
    "Sale ID",
    "Sale Date",
    "Sale Time",
    "Customer Name",
    "Products Sold",
    "Total Amount",
  ];

  const rows = filteredSales.map((sale) => {
    const saleDate = new Date(sale.saleDate || sale.createdAt);

    const productsSold = sale.products
      .map((item) => `${item.product?.name || "N/A"} (Qty: ${item.quantity})`)
      .join("; ");

    return [
      sale._id,
      saleDate.toLocaleDateString("en-IN"),
      saleDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      sale.customer?.name || "N/A",
      productsSold,
      `₹${Number(sale.totalAmount || 0).toLocaleString("en-IN")}`,
    ];
  });

  const csvContent = [
    headers,
    ...rows,
  ]
    .map((row) =>
      row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
    )
    .join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Sales_Report.csv";
  link.click();

  URL.revokeObjectURL(url);

  toast.success("Sales report exported successfully!");
};


const handleExportPDF = () => {
  if (filteredSales.length === 0) {
    toast.error("No sales records available to export.");
    return;
  }

  const doc = new jsPDF();

  // Report title
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text(
  "Inventory Management System",
  doc.internal.pageSize.getWidth() / 2,
  20,
  { align: "center" }
);

  doc.setFontSize(14);
  doc.text("Sales Report", 14, 30);

  // Report generation date
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Generated on: ${new Date().toLocaleDateString("en-IN")}`,
    14,
    38
  );

  // Prepare sales data
  const tableRows = filteredSales.map((sale) => {
    const saleDate = new Date(sale.saleDate || sale.createdAt);

    return [
      sale._id,
      saleDate.toLocaleDateString("en-IN"),
      sale.customer?.name || "N/A",
    sale.products
  .map(
    (item) =>
      `${item.product?.name || "N/A"} (Qty: ${item.quantity})`
  )
  .join("\n"),
      `Rs. ${Number(sale.totalAmount || 0).toLocaleString("en-IN")}`,
    ];
  });

  // Create sales table
  autoTable(doc, {
    startY: 45,
    head: [
      ["Sale ID", "Date", "Customer", "Products Sold", "Total Amount"],
    ],
    body: tableRows,
    theme: "grid",
   styles: {
  fontSize: 8,
  cellPadding: 3,
  valign: "middle",
  overflow: "linebreak",
},
    headStyles: {
      fillColor: [37, 99, 235],
    },
  });

  // Calculate Grand Total for the filtered report
const reportGrandTotal = filteredSales.reduce(
  (total, sale) => total + Number(sale.totalAmount || 0),
  0
);

  // Save PDF
  const finalY = doc.lastAutoTable.finalY + 12;

doc.setFontSize(11);

// Total Sales
doc.setFont("helvetica", "bold");
const salesLabel = "Total Sales:";
doc.text(salesLabel, 14, finalY);

const salesLabelWidth = doc.getTextWidth(salesLabel);

doc.setFont("helvetica", "normal");
doc.text(
  `${filteredSales.length}`,
  14 + salesLabelWidth + 3,
  finalY
);

// Grand Total
doc.setFont("helvetica", "bold");
const grandTotalLabel = "Grand Total:";
doc.text(grandTotalLabel, 14, finalY + 8);

const grandTotalLabelWidth = doc.getTextWidth(grandTotalLabel);

doc.setFont("helvetica", "normal");
doc.text(
  `Rs. ${reportGrandTotal.toLocaleString("en-IN")}`,
  14 + grandTotalLabelWidth + 3,
  finalY + 8
);
// Save PDF
doc.save("Sales_Report.pdf");

  toast.success("Sales PDF exported successfully!");
};



const handleExportExcel = async () => {
  if (filteredSales.length === 0) {
    toast.error("No sales records available to export.");
    return;
  }

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Sales Report");

  // Report title
  worksheet.mergeCells("A1:F1");
  worksheet.getCell("A1").value = "Inventory Management System";
  worksheet.getCell("A1").font = { size: 18, bold: true };
  worksheet.getCell("A1").alignment = { horizontal: "center" };

  worksheet.mergeCells("A2:F2");
  worksheet.getCell("A2").value = "Sales Report";
  worksheet.getCell("A2").font = { size: 14, bold: true };
  worksheet.getCell("A2").alignment = { horizontal: "center" };

  worksheet.mergeCells("A3:F3");
  worksheet.getCell("A3").value =
    `Generated on: ${new Date().toLocaleDateString("en-IN")}`;

  // Column headings
  worksheet.addRow([]);

  const headerRow = worksheet.addRow([
    "Sale ID",
    "Sale Date",
    "Sale Time",
    "Customer Name",
    "Products Sold",
    "Total Amount",
  ]);

  headerRow.font = {
    bold: true,
    color: { argb: "FFFFFFFF" },
  };

  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF2563EB" },
  };

  headerRow.alignment = {
    horizontal: "center",
    vertical: "middle",
    wrapText: true,
  };

  // Sales records
  filteredSales.forEach((sale) => {
    const saleDate = new Date(sale.saleDate || sale.createdAt);

    const productsSold = sale.products
      .map(
        (item) =>
          `${item.product?.name || "N/A"} (Qty: ${item.quantity})`
      )
      .join("\n");

    const row = worksheet.addRow([
      sale._id,
      saleDate.toLocaleDateString("en-IN"),
      saleDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      sale.customer?.name || "N/A",
      productsSold,
      Number(sale.totalAmount || 0),
    ]);

    // Enable text wrapping
    row.getCell(5).alignment = {
      wrapText: true,
      vertical: "top",
    };

    row.getCell(6).numFmt = '"₹"#,##,##0.00';

    // Adjust row height
    const productCount = sale.products.length;
    row.height = Math.max(25, productCount * 20);
  }); // Important: closes the forEach loop

  // Calculate Grand Total
  const grandTotal = filteredSales.reduce(
    (total, sale) => total + Number(sale.totalAmount || 0),
    0
  );

  // Add spacing above Grand Total
   worksheet.addRow([]).height = 15;

  // Add Grand Total row
  const totalRow = worksheet.addRow([
    "",
    "",
    "",
    "",
    "Grand Total",
    grandTotal,
  ]);

  totalRow.font = { bold: true };
  totalRow.getCell(6).numFmt = '"₹"#,##,##0.00';

  // Column widths
  worksheet.columns = [
    { width: 28 },
    { width: 15 },
    { width: 15 },
    { width: 25 },
    { width: 45 },
    { width: 20 },
  ];

  // Download Excel workbook
  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "Sales_Report.xlsx";
  link.click();

  URL.revokeObjectURL(url);

  toast.success("Sales Excel report exported successfully!");
};




const handleResetFilters = () => {
  setSearchCustomer("");
  setFromDate("");
  setToDate("");
  setCurrentPage(1);
};

  // Fetches sales, customers and products.    
useEffect(() => {
  const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {

    if (!currentUser) {
      navigate("/login");
      return;
    }

    setUser(currentUser);

    try {
      const token = await currentUser.getIdToken();

      // Fetch MongoDB user details
      const userRes = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/users/currentUser`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setUser(userRes.data);

      const config = {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      };

      // Fetch Sales independently.
      try {
        const salesResponse = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/sales`,
          config
        );
        setSales(salesResponse.data);
      } catch (error) {
        console.error("Error fetching sales:", error);
        toast.error("Unable to load sales data");
      }

      // Fetch Customers independently.
      try {
        const customerResponse = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/customers`,
          config
        );
        setCustomers(customerResponse.data);
      } catch (error) {
        console.error("Error fetching customers:", error);
        toast.error("Unable to load customers");
      }

      // Fetch Products independently.
      try {
        const productResponse = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/products`,
          config
        );
        setProducts(productResponse.data);
      } catch (error) {
        console.error("Error fetching products:", error);
        toast.error("Unable to load products");
      }

    } catch (error) {
      console.error("Authentication error:", error);
      toast.error("Unable to authenticate user");
    } finally {
      setLoading(false);
    }
  });

  return () => unsubscribe();
}, [navigate]);

  if (loading) {
    return <Loader message="Loading Sales..." />;
  }


// Sales Summary Calculations

const today = new Date();

const todaySales = sales.filter((sale) => {
  const saleDate = new Date(sale.saleDate || sale.createdAt);

  return saleDate.toDateString() === today.toDateString();
});

const monthlySales = sales.filter((sale) => {
  const saleDate = new Date(sale.saleDate || sale.createdAt);

  return (
    saleDate.getMonth() === today.getMonth() &&
    saleDate.getFullYear() === today.getFullYear()
  );
});

const totalRevenue = sales.reduce(
  (total, sale) => total + Number(sale.totalAmount || 0),
  0
);

const monthlyRevenue = monthlySales.reduce(
  (total, sale) => total + Number(sale.totalAmount || 0),
  0
);

const testAccountsCreateSale = async () => {
  try {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      console.error("No authenticated Firebase user found.");
      return;
    }

    const token = await currentUser.getIdToken();

    await axios.post(
      `${import.meta.env.VITE_API_URL}/api/sales`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.error("RBAC FAILED: Accounts user was allowed to create a sale!");

  } catch (error) {
    if (error.response?.status === 403) {
      console.log("RBAC WORKING: Accounts user denied Create Sale (403).");
      toast.success("RBAC working: Accounts cannot create sales.");
    } else {
      console.error("Unexpected test result:", {
        status: error.response?.status,
        response: error.response?.data,
        message: error.message,
      });

      toast.error(
        `Unexpected result: ${error.response?.status || "Network Error"}`
      );
    }
  }
};

//This calculates which five sales records should appear on the current page.

const filteredSales = sales.filter((sale) => {
  const customerName = sale.customer?.name?.toLowerCase() || "";

  const matchesCustomer = customerName.includes(
    searchCustomer.trim().toLowerCase()
  );

  const saleDate = new Date(sale.saleDate || sale.createdAt);
  const saleDateOnly = saleDate.toLocaleDateString("en-CA");

  const matchesFromDate = !fromDate || saleDateOnly >= fromDate;
  const matchesToDate = !toDate || saleDateOnly <= toDate;

  return matchesCustomer && matchesFromDate && matchesToDate;
});

const indexOfLastSale = currentPage * salesPerPage;
const indexOfFirstSale = indexOfLastSale - salesPerPage;

const currentSales = filteredSales.slice(
  indexOfFirstSale,
  indexOfLastSale
);

const totalPages = Math.ceil(filteredSales.length / salesPerPage);



  return (
    <div className="flex min-h-screen bg-gray-100">
      <Sidebar />

      <div className="flex-1">
        <Header user={user} />

        <div className="p-6">
          <h1 className="text-2xl font-bold mb-6">
            Sales Management 

                  {user?.department === "Accounts" && (
  <button
    type="button"
    onClick={testAccountsCreateSale}
    className="bg-red-600 text-white px-4 py-2 rounded"
  >
    Test Accounts Create Permission
  </button>
)}
          </h1>

    

          {/* Sales Summary Cards */}
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">

  {/* Total Sales */}
  {/* In Tailwind CSS, 600 represents the shade or intensity of the colour */}
  <div className="bg-white p-5 rounded-lg shadow-md">
    <h3 className="text-gray-500 text-sm font-medium">Total Sales</h3>
    <p className="text-2xl font-bold mt-2 text-blue-600">{sales.length}</p>
  </div>

  {/* Total Revenue */}
  <div className="bg-white p-5 rounded-lg shadow-md">
    <h3 className="text-gray-500 text-sm font-medium">Total Revenue</h3>
    <p className="text-2xl font-bold mt-2 text-green-600">
      ₹{totalRevenue.toLocaleString("en-IN")}
    </p>
  </div>

  {/* Today's Sales */}
  <div className="bg-white p-5 rounded-lg shadow-md">
    <h3 className="text-gray-500 text-sm font-medium">Today's Sales</h3>
    <p className="text-2xl font-bold mt-2 text-purple-600">{todaySales.length}</p>
  </div>

  {/* This Month's Sales */}
  <div className="bg-white p-5 rounded-lg shadow-md">
    <h3 className="text-gray-500 text-sm font-medium">This Month's Sales</h3>
    <p className="text-2xl font-bold mt-2 text-orange-600">{monthlySales.length}</p>
  </div>

  {/* This Month's Revenue */}
  <div className="bg-white p-5 rounded-lg shadow-md">
    <h3 className="text-gray-500 text-sm font-medium">This Month's Revenue</h3>
    <p className="text-2xl font-bold mt-2 text-teal-600">
      ₹{monthlyRevenue.toLocaleString("en-IN")}
    </p>
  </div>

</div>

          {/* Create Sale Form */}
          {canCreateSale && (

          
          <div className="bg-white p-6 rounded-lg shadow-md mb-8">

            <h2 className="text-xl font-semibold mb-5">
              Create New Sale
            </h2>

            {/* Select Customer */}
            <div className="mb-5">
              <label className="block font-medium mb-2">
                Select Customer
              </label>

              <select
                value={selectedCustomer}
                onChange={(e) => setSelectedCustomer(e.target.value)}
                className="w-full border border-gray-300 rounded-md p-2"
              >
                <option value="">Choose Customer</option>

                {customers.map((customer) => (
                  <option key={customer._id} value={customer._id}>
                    {customer.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Select Product */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">

              <div>
                <label className="block font-medium mb-2">
                  Select Product
                </label>

                <select
                  value={selectedProduct}
                  onChange={(e) => {
                    const productId = e.target.value;
                    setSelectedProduct(productId);

                    const product = products.find(
                      (item) => item._id === productId
                    );

                    setSellingPrice(
                      product?.price !== undefined
                        ? String(product.price)
                        : ""
                    );
                  }}
                  className="w-full border border-gray-300 rounded-md p-2"
                >
                  <option value="">Choose Product</option>

                  {products.map((product) => (
                    <option
                      key={product._id}
                      value={product._id}
                      disabled={product.quantity <= 0}
                    >
                      {product.name} ({product.sku}) - Stock: {product.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium mb-2">
                  Quantity
                </label>

                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="w-full border border-gray-300 rounded-md p-2"
                  placeholder="Enter quantity"
                />
              </div>

              <div>
                <label className="block font-medium mb-2">
                  Selling Price (per unit)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full border border-gray-300 rounded-md p-2"
                  placeholder="Enter selling price"
                />
              </div>

            </div>

            <div className="flex items-center gap-4">

           
              <button
                type="button"
                onClick={handleAddProduct}
                className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700"
              >
                Add Product
              </button>

              <button
                type="button"
                onClick={handleCreateSale}
                disabled={saleItems.length === 0 || !selectedCustomer}
                className="bg-green-600 text-white px-5 py-2 rounded-md hover:bg-green-700 disabled:bg-gray-400"
              >
                Confirm Sale
              </button>

            </div>

            {/* Products Added to Sale */}
            {saleItems.length > 0 && (
              <div className="mt-6 overflow-x-auto">

                <h3 className="font-semibold mb-3">
                  Products in this Sale
                </h3>

                <table className="w-full border-collapse border border-gray-300">
                  <thead>
                    <tr className="bg-gray-100">
                      <th className="border p-3">Product</th>
                      <th className="border p-3">SKU</th>
                      <th className="border p-3">Quantity</th>
                      <th className="border p-3">Unit Price</th>
                      <th className="border p-3">Subtotal</th>
                    </tr>
                  </thead>

                  <tbody>
                    {saleItems.map((item) => (
                      <tr key={item.product}>
                        <td className="border p-3">{item.name}</td>
                        <td className="border p-3">{item.sku}</td>
                        <td className="border p-3">{item.quantity}</td>
                        <td className="border p-3">
                          ₹{item.sellingPrice.toLocaleString("en-IN")}
                        </td>
                        <td className="border p-3">
                          ₹{item.subtotal.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="text-right mt-4 text-lg font-bold">
                  Total Amount: ₹{totalAmount.toLocaleString("en-IN")}
                </div>

              </div>
            )}
          </div>

          )}

          {/* Sales History */}
          <div className="bg-white p-6 rounded-lg shadow-md">

            <h2 className="text-xl font-semibold mb-5">
              Sales History
            </h2>


<div className="flex flex-wrap items-end gap-4 mb-4">
           {/* This gives you a search box that matches full or partial customer names. */}
            <div className="mb-4">
  <label className="block text-sm font-medium mb-1">
    Search Customer
  </label>

  <input
    type="text"
    value={searchCustomer}
    onChange={(e) => {
      setSearchCustomer(e.target.value);
      setCurrentPage(1);
    }}
    placeholder="Enter customer name"
    className="border rounded-md px-3 py-2 w-64"
  />
</div>

<div className="mb-4">
  <label className="block text-sm font-medium mb-1">
    From Date
  </label>

  <input
    type="date"
    value={fromDate}
    onChange={(e) => {
      setFromDate(e.target.value);
      setCurrentPage(1);
    }}
    className="border rounded-md px-3 py-2"
  />
</div>

<div className="mb-4">
  <label className="block text-sm font-medium mb-1">
    To Date
  </label>

  <input
    type="date"
    value={toDate}
    min={fromDate || undefined}
    onChange={(e) => {
      setToDate(e.target.value);
      setCurrentPage(1);
    }}
    className="border rounded-md px-3 py-2"
  />
</div>
</div>
<div className="flex justify-between items-center mt-3 mb-6">
  <button
    onClick={handleResetFilters}
    className="bg-gray-500 text-white px-4 py-2 rounded-md hover:bg-gray-600"
  >
    Reset Filters
  </button>

  <button
    onClick={handleExportCSV}
    className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
  >
    Export CSV
  </button>

  <button
  onClick={handleExportPDF}
  className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
>
  Export PDF
</button>

<button 
onClick={handleExportExcel}
className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700"
>
Export Excel
</button>

</div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">

                <thead>
                  <tr className="bg-gray-100">
                    <th className="border p-3">Date</th>
                    <th className="border p-3">Customer</th>
                    <th className="border p-3">Products</th>
                    <th className="border p-3">Total Amount</th>
                    <th className="border p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {currentSales.length > 0 ? (
                    currentSales.map((sale) => (
                      <tr key={sale._id}>

                        <td className="border p-3">
                          {new Date(
                            sale.saleDate || sale.createdAt
                          ).toLocaleDateString("en-IN")}
                        </td>

                        <td className="border p-3">
                          {sale.customer?.name || "N/A"}
                        </td>

                        <td className="border p-3">
                          {sale.products.map((item, index) => (
                            <div key={index} className="mb-1">
                              {item.product?.name || "Product"}
                              {" "}× {item.quantity}
                            </div>
                          ))}
                        </td>

                        <td className="border p-3">
                          ₹{Number(sale.totalAmount).toLocaleString("en-IN")}
                        </td>

                        <td className="border p-3 text-center">
  <button
    onClick={() => setSelectedSale(sale)}
    className="bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700"
  >
    View Details
  </button>
</td>

                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="5"
                        className="border p-5 text-center text-gray-500"
                      >
                        No sales records found.
                      </td>
                    </tr>
                  )}
                </tbody>

              </table>

{/* Pagination */}
<div className="flex justify-center items-center gap-4 mt-5">
  <button
    onClick={() => setCurrentPage((prev) => prev - 1)}
    disabled={currentPage === 1}
    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
  >
    Previous
  </button>

  <span className="font-medium">
    Page {currentPage} of {totalPages || 1}
  </span>

  <button
    onClick={() => setCurrentPage((prev) => prev + 1)}
    disabled={currentPage >= totalPages}
    className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
  >
    Next
  </button>
</div>

            </div>
          </div>

        </div>
      </div>


{/* Sale Details Modal */}
{selectedSale && (
  <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">

    <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">
          Sale Details
        </h2>

        <button
          onClick={() => setSelectedSale(null)}
          className="text-gray-500 hover:text-red-600 text-2xl"
        >
          &times;
        </button>
      </div>

      <p>
        <strong>Sale ID</strong>: {selectedSale._id}
      </p>

  <p className="mb-5">
  <strong>Sale Date:</strong>{" "}
  {new Date(selectedSale.saleDate || selectedSale.createdAt).toLocaleDateString("en-IN")}
  <span className="ml-6">
    <strong>Sale Time:</strong>{" "}
    {new Date(selectedSale.saleDate || selectedSale.createdAt).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })}
  </span>
</p>

      <h3 className="font-semibold text-lg mb-2">
        Customer Details
      </h3>

      <div className="bg-gray-50 p-4 rounded-md mb-6">
        <p><strong>Name:</strong> {selectedSale.customer?.name || "N/A"}</p>
        <p><strong>Email:</strong> {selectedSale.customer?.email || "N/A"}</p>
        <p><strong>Phone:</strong> {selectedSale.customer?.phone || "N/A"}</p>
        <p><strong>Address:</strong> {selectedSale.customer?.streetAddress || "N/A"}</p>
        <p><strong>City:</strong> {selectedSale.customer?.city || "N/A"}</p>
        <p><strong>State:</strong> {selectedSale.customer?.state || "N/A"}</p>
        <p><strong>PIN Code:</strong> {selectedSale.customer?.pinCode || "N/A"}</p>
        <p><strong>Country:</strong> {selectedSale.customer?.country || "N/A"}</p>
      </div>

      <h3 className="font-semibold text-lg mb-3">
        Products Sold
      </h3>

      <div className="overflow-x-auto mb-5">
        <table className="w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-gray-100">
              <th className="border p-3">Product</th>
              <th className="border p-3">SKU</th>
              <th className="border p-3">Quantity</th>
              <th className="border p-3">Unit Price</th>
              <th className="border p-3">Subtotal</th>
            </tr>
          </thead>

          <tbody>
            {selectedSale.products.map((item, index) => (
              <tr key={index}>
                <td className="border p-3">
                  {item.product?.name || "N/A"}
                </td>
                <td className="border p-3">
                  {item.product?.sku || "N/A"}
                </td>
                <td className="border p-3">
                  {item.quantity}
                </td>
                <td className="border p-3">
                  ₹{Number(item.sellingPrice).toLocaleString("en-IN")}
                </td>
                <td className="border p-3">
                  ₹{Number(item.subtotal).toLocaleString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-right text-xl font-bold mb-6">
        Total Amount: ₹
        {Number(selectedSale.totalAmount).toLocaleString("en-IN")}
      </div>

      <div className="text-right">
        <button
          onClick={() => setSelectedSale(null)}
          className="bg-blue-600 text-white px-5 py-2 rounded-md hover:bg-blue-700"
        >
          Close
        </button>
      </div>

    </div>
  </div>
)}

    </div>
  );
};

export default SalesManagement;

