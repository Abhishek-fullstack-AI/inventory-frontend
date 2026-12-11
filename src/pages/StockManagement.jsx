import { useState,useEffect } from "react";
import Header from "../header/Header";
import Sidebar from "../header/Sidebar";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";
import { toast } from "react-toastify";

const StockManagement = () => {

  const navigate = useNavigate();
  
  const [movementType, setMovementType] = useState("in");
  const [products, setProducts] = useState([]);
  const [product, setProduct] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const [purchasePrice, setPurchasePrice] = useState("");

  const [suppliers, setSuppliers] = useState([]);  //suppliers will hold the supplier list fetched from MongoDB.
  const [supplier, setSupplier] = useState("");  //supplier will hold the supplier selected by the user.

  useEffect(()=>{

       //Firebase authentication
       const unsubscribe = onAuthStateChanged(auth,(user)=>{

          if (!user)
          {
            navigate("/login");
            return;
          }

          fetchProducts(user);
          fetchSuppliers(user);

       });

       return() => unsubscribe();


  },[navigate]);

  const fetchProducts = async (user) => {

    try {

      const token = await user.getIdToken();

      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/products`,
        {
          headers:{
            Authorization:`Bearer ${token}`,
          },
        }
      );

      console.log("PRODUCTS RES DATA:", res.data);

      setProducts(res.data);

    } catch (err) {

      console.log("Error fetching products:", err);

    }

  };

  const fetchSuppliers = async (user) => {
  try {
    const token = await user.getIdToken();

    const res = await axios.get(
      `${import.meta.env.VITE_API_URL}/api/suppliers`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    setSuppliers(res.data);

  } catch (error) {
    console.error("Failed to fetch suppliers:", error);
  }
};


const handleSubmit = async (e) => {
  e.preventDefault();

  if (!product || !quantity || !reason) {
    alert("Please fill in all fields.");
    return;
  }

if (
  movementType === "in" &&
  (
    purchasePrice === "" ||
    Number(purchasePrice) < 0 ||
    !Number.isFinite(Number(purchasePrice)) ||
    (
      Number(purchasePrice) === 0 &&
      reason !== "Donation / Free stock"
    )
  )
) {
  toast.error(
    "Please enter a valid Cost per Unit. Zero cost is allowed only for Donation / Free stock."
  );
  return;
}

if (
  movementType === "in" &&
  reason === "Supplier delivery" &&
  !supplier
) {
  toast.error("Please select a supplier.");
  return;
}

  try {
    const user = auth.currentUser;

    if (!user) {
      toast.error("Please login again.");
      navigate("/login");
      return;
    }

    const token = await user.getIdToken();

    const res = await axios.post(
      `${import.meta.env.VITE_API_URL}/api/products/stock`,
    {
  productId: product,
  movementType,
  quantity: Number(quantity),
  purchasePrice: movementType === "in" ? Number(purchasePrice) : undefined,
  supplier: movementType === "in" && reason === "Supplier delivery" ? supplier : undefined,
  reason,
},
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    //alert(res.data.message);

    //state-reset section

    setProduct("");
    setQuantity("");
    setReason("");
    setPurchasePrice("");
    setSupplier("");

    await fetchProducts(user);

    toast.success("Stock updated and history recorded successfully");
    
  } catch (error) {
    toast.error(
      error.response?.data?.message ||
      "Failed to update stock."
    );
  }
};


  return (
    <div className="flex">
      <Sidebar />

      <div className="flex-1">
        <Header />
        
        <div className="p-6 flex flex-col items-center">
          <h1 className="text-2xl font-bold mb-2">
            Stock Management
          </h1>

          <p className="text-gray-600 mb-6">
            Record stock received or issued.
          </p>

          <form
            onSubmit={handleSubmit}
            className="w-full max-w-xl bg-white p-6 rounded-lg shadow space-y-5"
          >
            <div>
              <label className="block mb-2 font-medium">
                Transaction Type
              </label>

              <div className="flex gap-6">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="in"
                    checked={movementType === "in"}
                    onChange={(e) => {
                      setMovementType(e.target.value);
                      setPurchasePrice("");
                      setReason("");
                      setSupplier("");
                     }}
                  />
                  Stock In
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    value="out"
                    checked={movementType === "out"}
                    onChange={(e) => {
                       setMovementType(e.target.value);
                       setPurchasePrice("");          
                      setReason("");
                      setSupplier("");
                    }}
                  />
                  Stock Out
                </label>
              </div>
            </div>

            <div>
              <label className="block mb-2 font-medium">
                Select Product
              </label>

              <select
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className="w-full border rounded p-2"
                required
              >
                <option value="">Choose a product</option>
                {products.map((product)=>(

                  <option key={product._id} value={product._id}>{product.name}
                  </option>
                  ))}
              </select>

              {product && (
               <p className="mt-2 text-sm text-gray-600">
    Current Stock:{" "}
    {products.find((item) => item._id === product)?.quantity}
  </p>
)}
            </div>

            <div>
              <label className="block mb-2 font-medium">
                Quantity
              </label>

              <input
                type="number"
                min="1"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border rounded p-2"
                placeholder="Enter quantity"
                required
              />
            </div>

            {/*  for InventoryBatch insertion of Purchase price */}

            {movementType === "in" && (
  <div>
    <label className="block mb-2 font-medium">
      Cost per Unit (₹)
    </label>

    <input
      type="number"
      min="0"
      step="0.01"
      value={purchasePrice}
      onChange={(e) => setPurchasePrice(e.target.value)}
      className="w-full border rounded p-2"
      required
    />
  </div>
)}

            {movementType === "in" && reason === "Supplier delivery" && (
                      <div>
                        <label className="block mb-2 font-medium">
                          Supplier
                        </label>

                        <select
                          value={supplier}
                          onChange={(e) => setSupplier(e.target.value)}
                          className="w-full border rounded p-2"
                          required
                        >
                          <option value="">Select Supplier</option>

                          {suppliers.map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
)}

            <div>
           <label className="block mb-2 font-medium">
  Reason
</label>

<select
  value={reason}
  onChange={(e) => {
    setReason(e.target.value);
    setSupplier("");
  }}
  className="w-full border rounded p-2"
  required
>
  <option value="">Choose a reason</option>

  {movementType === "in" ? (
    <>
      <option value="Supplier delivery">Supplier delivery</option>
      <option value="Customer return">Customer return</option>
      <option value="Stock adjustment">Stock adjustment</option>
      <option value="Transfer in">Transfer in</option>
      <option value="Opening stock">Opening stock</option>
      <option value="Donation / Free stock">Donation / Free stock</option>
      <option value="Production completion">Production completion</option>
    </>
  ) : (
    <>
      <option value="Internal use">Internal use</option>
      <option value="Damaged stock">Damaged stock</option>
      <option value="Stock correction">Stock correction</option>
      <option value="Transfer out">Transfer out</option>
      <option value="Other">Other</option>
    </>
  )}
</select>
            </div>

            <button
              type="submit"
              className="bg-blue-600 text-white px-5 py-2 rounded hover:bg-blue-700"
            >
              Record {movementType === "in" ? "Stock In" : "Stock Out"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default StockManagement;
