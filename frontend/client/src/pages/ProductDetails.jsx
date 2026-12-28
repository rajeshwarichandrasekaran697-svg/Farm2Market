import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";

function ProductDetails() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [rating, setRating] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    fetch(" https://farm2market-1kji.onrender.com/api/products")
      .then((res) => res.json())
      .then((data) => {
        const found = data.find((p) => p._id === id);
        setProduct(found);
      });
  }, [id]);

  const submitReview = async () => {
    await fetch(
      ` https://farm2market-1kji.onrender.com/api/products/${id}/review`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user: "studentUser",
          rating,
          comment,
        }),
      },
    );

    alert("Review Added ✅");
    window.location.reload();
  };

  if (!product) return <p>Loading...</p>;

  return (
    <div style={{ padding: 20 }}>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <p>₹ {product.price}</p>

      {product.image && (
        <img
          src={` https://farm2market-1kji.onrender.com/uploads/${product.image}`}
          width="300"
          alt=""
        />
      )}

      {product.video && (
        <video width="300" controls>
          <source
            src={` https://farm2market-1kji.onrender.com/uploads/${product.video}`}
          />
        </video>
      )}

      <h3>Reviews</h3>

      {product.reviews.map((r, i) => (
        <div key={i}>
          <p>
            <b>{r.user}</b>
          </p>
          <p>⭐ {r.rating}</p>
          <p>{r.comment}</p>
          <hr />
        </div>
      ))}

      <h3>Add Review</h3>

      <input
        type="number"
        placeholder="Rating (1-5)"
        onChange={(e) => setRating(e.target.value)}
      />
      <br />
      <br />

      <textarea
        placeholder="Comment"
        onChange={(e) => setComment(e.target.value)}
      />
      <br />
      <br />

      <button onClick={submitReview}>Submit</button>
    </div>
  );
}

export default ProductDetails;
