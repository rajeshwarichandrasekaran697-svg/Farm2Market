module.exports = function(req,res,next){

  if(req.user.role !== "farmer"){
    return res.status(403).json({
      message:"Seller access only"
    });
  }

  next();
}