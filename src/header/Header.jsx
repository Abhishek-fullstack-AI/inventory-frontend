
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

const Header = ({ user }) => {

  const navigate = useNavigate();

  const [headerUser, setHeaderUser] = useState(null);

  // Fetch logged-in user's profile when the page
  // does not provide a user object.

  useEffect(() => {

    if (user?.name) {
      setHeaderUser(user);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {

      if (!currentUser) {
        setHeaderUser(null);
        return;
      }

      try {

        const token = await currentUser.getIdToken();

        const res = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/users/currentUser`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        setHeaderUser(res.data);

      } catch (err) {

        console.error("Unable to fetch header user:", err);

      }

    });

    return () => unsubscribe();

  }, [user]);

  const displayUser = user?.name ? user : headerUser;

  const handleLogout = async () => {

    try {

      await signOut(auth);

      navigate("/login");

    } catch (err) {

      console.error("Logout failed:", err);

    }

  };

  return (

    <header className="h-16 bg-white shadow flex items-center justify-between px-6">

      {/* Centre */}
      <h1 className="text-xl font-bold text-slate-700">
        Inventory System
      </h1>

      {/* Right side */}
      <div className="flex items-center gap-5">

        <span className="bg-blue-100 text-blue-700 px-4 py-2 rounded-full font-semibold shadow-sm flex items-center gap-2">

          <span className="text-lg">👤</span>

          {displayUser?.name || "Loading..."}

        </span>

        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
        >
          Logout
        </button>

      </div>

    </header>

  );

};

export default Header;
