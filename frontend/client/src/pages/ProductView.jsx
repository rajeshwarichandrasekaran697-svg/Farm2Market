export default function ProductView({product}){

return(

<div>

<h1>{product.name}</h1>

<img src={product.image} width="400"/>

<video src={product.video} controls width="400"></video>

<marquee>{product.description}</marquee>

<h2>Price : ₹{product.price}</h2>

<h2>Stock : {product.quantity}</h2>

<button>Order</button>

</div>

)

}