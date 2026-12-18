import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

import { BrowserRouter, Routes, Route } from "react-router-dom";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Signup from "./pages/Signup";
import Product from "./pages/Products";
import AddProduct from "./pages/AddProduct"; 
import EditProduct from "./pages/EditProduct";
import Categories from "./pages/Categories.jsx";
import EditCategory from "./pages/EditCategory";
import StockManagement from "./pages/StockManagement";
import StockHistory from "./pages/StockHistory";
import ForgotPassword from "./pages/ForgotPassword";
import AIAssistant from "./pages/AIAssistant";
import Suppliers from "./pages/Suppliers";
import AddSupplier from "./pages/AddSupplier";
import EditSupplier from "./pages/EditSupplier";
import PurchaseManagement from "./pages/PurchaseManagement";
import CustomerManagement from "./pages/CustomerManagement";
import AddCustomer from "./pages/AddCustomer.jsx";
import EditCustomer from "./pages/EditCustomer.jsx";
import SalesManagement from "./pages/SalesManagement.jsx";
import Reports from "./pages/Reports";
import SalesReports from "./pages/SalesReports";
import PurchaseReports from "./pages/PurchaseReports";
import StockReports from "./pages/StockReports";
import CustomerReports from "./pages/CustomerReports";

import { ToastContainer } from "react-toastify";



function App() {

  return (
    <BrowserRouter>
      
      <ToastContainer style={{ width: "650px" }}/>
      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard/>} />
        <Route path="/signup" element={<Signup/>}/>
        <Route path="/products" element={<Product/>}/>
        <Route path="/add-product" element={<AddProduct/>}/>
        <Route path="/edit-product/:id" element={<EditProduct/>}/>
        <Route path="/categories" element={<Categories/>}/>
        <Route path="/edit-category/:id"  element={<EditCategory/>}/>
        <Route path="/stock-management" element={<StockManagement/>}/>
        <Route path="/forgot-password" element={<ForgotPassword/>}/>
        <Route path="/ai-assistant" element={<AIAssistant/>}/>
        <Route path="/suppliers" element={<Suppliers/>}/>     
        <Route path="/customers" element={<CustomerManagement/>}/>
        
        <Route path="/add-customer" element={<AddCustomer/>}/>
        <Route path="/add-supplier" element={<AddSupplier />} />  
        <Route path="/edit-supplier/:id" element={<EditSupplier/>} />
        <Route path="/edit-customer/:id" element={<EditCustomer/>}/>
        <Route path="/purchase-management" element={<PurchaseManagement/>}/>
        <Route path="/sales-management" element={<SalesManagement/>}/>
        <Route path="/reports" element={<Reports/>}/>
        <Route path="/reports/sales-reports" element={<SalesReports/>}/>
        <Route path="/reports/purchase-reports" element={<PurchaseReports/>}/>
        <Route path="/reports/stock-reports" element={<StockReports/>}/>
        <Route path="/reports/customer-reports" element={<CustomerReports/>}/>
        <Route
  path="/stock-history"
  element={<StockHistory />}
/>
      </Routes>

    </BrowserRouter>
  );
  
}

export default App;
