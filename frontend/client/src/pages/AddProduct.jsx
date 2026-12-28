import { useState } from "react";
import axios from "axios";

function AddProduct() {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");
  const [quote, setQuote] = useState("");
  const [images, setImages] = useState([]);
  const [videos, setVideos] = useState([]);

  const submitProduct = async () => {
    const formData = new FormData();

    formData.append("name", name);
    formData.append("price", price);
    formData.append("quantity", quantity);
    formData.append("quote", quote);

    for (let i = 0; i < images.length; i++) {
      formData.append("images", images[i]);
    }

    for (let i = 0; i < videos.length; i++) {
      formData.append("videos", videos[i]);
    }

    await axios.post(
      " https://farm2market-1kji.onrender.com/api/products/add",
      formData,
    );

    alert("Product Added");
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>Add Product</h2>

      <input
        placeholder="Product Name"
        onChange={(e) => setName(e.target.value)}
      />

      <br />
      <br />

      <input placeholder="Price" onChange={(e) => setPrice(e.target.value)} />

      <br />
      <br />

      <input
        placeholder="Quantity"
        onChange={(e) => setQuantity(e.target.value)}
      />

      <br />
      <br />

      <input
        placeholder="Farmer Quote"
        onChange={(e) => setQuote(e.target.value)}
      />

      <br />
      <br />

      <label>Images</label>

      <input type="file" multiple onChange={(e) => setImages(e.target.files)} />

      <br />
      <br />

      <label>Videos</label>

      <input type="file" multiple onChange={(e) => setVideos(e.target.files)} />

      <br />
      <br />

      <button onClick={submitProduct}>Add Product</button>
    </div>
  );
}

export default AddProduct;
