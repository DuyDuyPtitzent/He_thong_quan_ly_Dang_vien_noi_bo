import { BadRequestException } from "@nestjs/common";
import { cacTruongHoSoDuocSua } from "./cap-nhat-ho-so.dto";

export const cacTruongDiaChiCapNhat = [
  "phanLoaiNoiSinh",
  "quocGia",
  "tinhThanhPho",
  "quanHuyen",
  "xaPhuong",
  "diaChiChiTiet",
] as const;

const loiDuLieu = (message: string) =>
  new BadRequestException({ maLoi: "DU_LIEU_KHONG_HOP_LE", thongBao: message });

export function chuanHoaThayDoiHoSo(
  input: Record<string, unknown>,
  allowed: string[],
): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [field, raw] of Object.entries(input)) {
    if (
      !cacTruongHoSoDuocSua.includes(field as never) ||
      !allowed.includes(field)
    )
      throw loiDuLieu(`Trường ${field} không được mở trong đợt cập nhật này.`);
    if (field.startsWith("diaChi.")) {
      const type = field.slice("diaChi.".length);
      if (
        !["NOI_SINH", "QUE_QUAN", "THUONG_TRU", "NOI_O_HIEN_NAY"].includes(
          type,
        ) ||
        !raw ||
        typeof raw !== "object" ||
        Array.isArray(raw)
      )
        throw loiDuLieu("Thông tin địa chỉ không hợp lệ.");
      const address = raw as Record<string, unknown>;
      if (
        Object.keys(address).some(
          (key) => !cacTruongDiaChiCapNhat.includes(key as never),
        )
      )
        throw loiDuLieu("Địa chỉ có trường không được phép cập nhật.");
      for (const [key, value] of Object.entries(address))
        if (value !== null && (typeof value !== "string" || value.length > 500))
          throw loiDuLieu("Giá trị địa chỉ không hợp lệ.");
      if (type !== "NOI_SINH" && "phanLoaiNoiSinh" in address)
        throw loiDuLieu("Phân loại nơi sinh chỉ dùng cho địa chỉ nơi sinh.");
      output[field] = Object.fromEntries(
        Object.entries(address).map(([key, value]) => [
          key,
          typeof value === "string" ? value.trim() || null : value,
        ]),
      );
      continue;
    }
    if (typeof raw !== "string" && raw !== null)
      throw loiDuLieu(`Giá trị ${field} không hợp lệ.`);
    const value = typeof raw === "string" ? raw.trim() : null;
    if (field === "hoVaTen" && !value)
      throw loiDuLieu("Họ và tên không được để trống.");
    if (field === "khoaDangVien" && value && value.length > 50)
      throw loiDuLieu("Khóa Đảng viên không được vượt quá 50 ký tự.");
    if (value && field.endsWith(".soCccd") && !/^\d{12}$/.test(value))
      throw loiDuLieu("Số CCCD phải gồm đúng 12 chữ số.");
    if (
      value &&
      field.endsWith(".emailLienHe") &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    )
      throw loiDuLieu("Thư điện tử không đúng định dạng.");
    if (
      value &&
      /\.soDienThoai(?:BoNguoiNuoiDuong|MeNguoiNuoiDuong)?$/.test(field) &&
      !/^\+?[0-9 ().-]{7,30}$/.test(value)
    )
      throw loiDuLieu(
        "Số điện thoại chỉ được gồm số và các ký tự + ( ) . -; độ dài từ 7 đến 30 ký tự.",
      );
    if (
      (value && field.endsWith(".ngaySinh")) ||
      (value && field.endsWith(".ngayCapCccd"))
    ) {
      const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value!)
        ? new Date(`${value}T00:00:00.000Z`)
        : null;
      if (
        !parsed ||
        Number.isNaN(parsed.getTime()) ||
        parsed.toISOString().slice(0, 10) !== value
      )
        throw loiDuLieu("Ngày tháng không đúng định dạng.");
    }
    const max =
      field === "hoVaTen"
        ? 200
        : /\.soDienThoai(?:BoNguoiNuoiDuong|MeNguoiNuoiDuong)?$/.test(field)
          ? 30
          : field.endsWith(".noiCapCccd")
            ? 250
            : 100;
    if (value && value.length > max)
      throw loiDuLieu(`Giá trị ${field} vượt quá giới hạn.`);
    output[field] = value;
  }
  return output;
}
