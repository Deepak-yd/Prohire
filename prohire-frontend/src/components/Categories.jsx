import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchCategories } from "../api";

function Categories() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetchCategories().then(setCategories).catch(() => setError("Categories are unavailable."));
  }, []);

  return (
    <section className="bg-white py-16">
      
      <div className="max-w-7xl mx-auto px-6">

        <h2 className="text-3xl font-bold text-center mb-10">
          Freelance Categories
        </h2>

        {error && <p role="alert">{error}</p>}
        <div className="grid md:grid-cols-4 gap-6">

          {categories.map((cat) => (
            <button type="button" onClick={() => navigate(`/professionals?category=${encodeURIComponent(cat.name)}`)}
              key={cat.id}
              className="text-left p-6 border rounded-lg shadow-sm hover:shadow-md transition"
            >
              <h3 className="text-xl font-semibold">
                {cat.name}
              </h3>

              <p className="text-gray-600 mt-2">
                {cat.description || "Discover talent and projects"}
              </p>
            </button>
          ))}

        </div>

      </div>

    </section>
  );
}

export default Categories;
