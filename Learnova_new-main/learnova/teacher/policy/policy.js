import { initLegalPage } from "../../assets/js/legal.js";
import { initLegalExtras } from "../../assets/js/legal-extras.js";

export function init(root) {
  const base = initLegalPage(root); //khởi tạo trang chính sách, trả về hàm dọn dẹp khi rời trang
  const extras = initLegalExtras(root, "policy"); // mục lục thả xuống (mobile) + hộp đồng ý
  return () => {
    if (typeof base === "function") base(); //dọn dẹp trang chính sách
    extras(); //dọn dẹp mục lục thả xuống (mobile) + hộp đồng ý
  };
}
