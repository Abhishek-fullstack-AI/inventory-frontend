import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import axios from "axios";

import { auth } from "../firebase";
import { toast } from "react-toastify";

const Sidebar = () => {

  const [user, setUser] = useState(null);

  useEffect(() => {

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {

      if (!currentUser) {
        setUser(null);
        return;
      }

      try {
        const token = await currentUser.getIdToken();

        //Get the current logged-in users MongoDb record using the API endpoint api/users/currentUser and Firebase authentication

        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/users/currentUser`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setUser(response.data);

      } catch (error) {
        console.error("Error fetching Sidebar user:", error);
        toast.error("Error fetching Sidebar user");
      }

    });

    return () => unsubscribe();

  }, []);

  // Purchase link permissions
  //Only Admin, Procurement and Accounts dept users can get the purchase link in the sidebar

  const canAccessPurchases =
    user?.isAdmin ||
    ["Procurement", "Accounts"].includes(user?.department);

// Supplier link permissions
// Only Admin, Procurement and Accounts can access Suppliers

const canAccessSuppliers =
  user?.isAdmin ||
  ["Procurement", "Accounts"].includes(user?.department);

  //Customer link permissions
  //Admin,Sales,Accounts,Management can access Suppliers

  const canAccessCustomers = 
     user?.isAdmin || ["Sales", "Accounts","Management"].includes(user?.department);

  //Sales link permissions
  //Admin,Sales,Accounts,Management can access Sales

  const canAccessSales =
      user?.isAdmin ||
      ["Sales", "Accounts", "Management"].includes(user?.department);   

  return (
    <div className="w-64 min-h-screen bg-slate-800 text-white p-5">

      <nav className="space-y-3">

        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/dashboard">Dashboard</Link>
        </div>

        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/categories">Categories</Link>
        </div>

        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/products">Products</Link>
        </div>

        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/stock-management">Stock Management</Link>
        </div>

        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/stock-history">Stock History</Link>
        </div>

        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/ai-assistant">AI Inventory Assistant</Link>
        </div>

       {canAccessSuppliers && (
          <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
            <Link to="/suppliers">Suppliers</Link>
          </div>
       )}

       {canAccessCustomers && (
        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/customers">Customers</Link>
        </div>
        )}

        {canAccessPurchases && (
          <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
            <Link to="/purchase-management">Purchases</Link>
          </div>
        )}


      {canAccessSales && (
        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/sales-management">Sales</Link>
        </div>
       )}
      
        <div className="px-3 py-2 rounded hover:bg-slate-700 cursor-pointer">
          <Link to="/reports">Reports</Link>
        </div>

      </nav>

    </div>
  );
};

export default Sidebar;
