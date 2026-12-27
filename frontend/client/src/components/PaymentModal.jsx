import { QRCodeCanvas } from "qrcode.react";

function PaymentModal({ product, onClose, onSuccess }) {

  const upiId = product.upiId || "agribazaar@upi";

  const upiLink =
    `upi://pay?pa=${upiId}&pn=Farmer&am=${product.price}&cu=INR`;

  const openUPI = () => {
    const isMobile =
      /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
      window.location.href = upiLink;
    } else {
      alert("📱 Scan QR with mobile");
    }
  };

  return (
    <div style={overlay}>
      <div style={modal}>
        <h2>Pay ₹{product.price}</h2>

        {/* ✅ QR */}
        <QRCodeCanvas value={upiLink} size={220} />

        <p>Scan using any UPI app</p>

        <button style={btn} onClick={openUPI}>
          Open UPI App
        </button>

        <br/><br/>

        <button
          style={{...btn,background:"green",color:"#fff"}}
          onClick={onSuccess}
        >
          ✅ Payment Done
        </button>

        <button onClick={onClose}>Cancel</button>
      </div>
    </div>
  );
}

const overlay={
position:"fixed",top:0,left:0,width:"100%",height:"100%",
background:"rgba(0,0,0,0.6)",display:"flex",
justifyContent:"center",alignItems:"center"
}

const modal={
background:"#fff",padding:20,borderRadius:10,textAlign:"center"
}

const btn={
padding:10,margin:5,cursor:"pointer"
}

export default PaymentModal;