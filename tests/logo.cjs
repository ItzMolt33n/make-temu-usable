const sharp = require("sharp");

// The author's 1024px square has a 594 × 488px mark. Use the same square
// viewport for every Chrome icon and keep a white margin around the orange edge.
module.exports = size => sharp("art/mtu.jpg")
  .extract({left:192,top:192,width:640,height:640})
  .resize(size);
