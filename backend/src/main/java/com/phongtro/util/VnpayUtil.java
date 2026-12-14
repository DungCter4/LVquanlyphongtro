package com.phongtro.util;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

/**
 * Tiện ích ký và xác thực chữ ký HMAC-SHA512 theo chuẩn cổng thanh toán VNPay v2.1.0.
 */
public final class VnpayUtil {

    private VnpayUtil() {
    }

    public static String hmacSHA512(String key, String data) {
        if (key == null || data == null) {
            throw new IllegalArgumentException("Key và Data không được null khi tạo HMAC-SHA512");
        }
        try {
            Mac hmac512 = Mac.getInstance("HmacSHA512");
            SecretKeySpec secretKey = new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512");
            hmac512.init(secretKey);
            byte[] result = hmac512.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder sb = new StringBuilder(2 * result.length);
            for (byte b : result) {
                sb.append(String.format("%02x", b & 0xff));
            }
            return sb.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể tạo chữ ký HMAC-SHA512 VNPay", ex);
        }
    }

    public static String buildSignedQuery(Map<String, String> params, String secret) {
        List<String> fieldNames = new ArrayList<>(params.keySet());
        Collections.sort(fieldNames);

        StringBuilder hashData = new StringBuilder();
        StringBuilder query = new StringBuilder();

        Iterator<String> itr = fieldNames.iterator();
        while (itr.hasNext()) {
            String fieldName = itr.next();
            String fieldValue = params.get(fieldName);
            if (fieldValue != null && !fieldValue.isEmpty()) {
                String encodedName = URLEncoder.encode(fieldName, StandardCharsets.US_ASCII);
                String encodedValue = URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII);

                hashData.append(encodedName).append('=').append(encodedValue);
                query.append(encodedName).append('=').append(encodedValue);

                if (itr.hasNext()) {
                    query.append('&');
                    hashData.append('&');
                }
            }
        }

        String hashPayload = removeTrailingAmpersand(hashData);
        String queryPayload = removeTrailingAmpersand(query);
        String vnpSecureHash = hmacSHA512(secret, hashPayload);
        return queryPayload + "&vnp_SecureHash=" + vnpSecureHash;
    }

    public static boolean verifySignature(Map<String, String> vnpParams, String secret) {
        if (vnpParams == null || secret == null || secret.isBlank()) {
            return false;
        }
        String receivedHash = vnpParams.get("vnp_SecureHash");
        if (receivedHash == null || receivedHash.isBlank()) {
            return false;
        }

        Map<String, String> fieldsToSign = new HashMap<>();
        for (Map.Entry<String, String> entry : vnpParams.entrySet()) {
            String key = entry.getKey();
            String val = entry.getValue();
            if ("vnp_SecureHash".equals(key) || "vnp_SecureHashType".equals(key)) {
                continue;
            }
            if (val != null && !val.isEmpty()) {
                fieldsToSign.put(key, val);
            }
        }

        List<String> fieldNames = new ArrayList<>(fieldsToSign.keySet());
        Collections.sort(fieldNames);

        StringBuilder hashData = new StringBuilder();
        Iterator<String> itr = fieldNames.iterator();
        while (itr.hasNext()) {
            String fieldName = itr.next();
            String fieldValue = fieldsToSign.get(fieldName);
            String encodedName = URLEncoder.encode(fieldName, StandardCharsets.US_ASCII);
            String encodedValue = URLEncoder.encode(fieldValue, StandardCharsets.US_ASCII);
            hashData.append(encodedName).append('=').append(encodedValue);
            if (itr.hasNext()) {
                hashData.append('&');
            }
        }

        String calculatedHash = hmacSHA512(secret, hashData.toString());
        return MessageDigest.isEqual(
                calculatedHash.toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8),
                receivedHash.trim().toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8)
        );
    }

    public static String resolveResponseMessage(String responseCode) {
        if (responseCode == null) {
            return "Không nhận được mã phản hồi từ cổng thanh toán VNPay";
        }
        return switch (responseCode) {
            case "00" -> "Giao dịch thanh toán thành công";
            case "07" -> "Trừ tiền thành công nhưng giao dịch bị nghi ngờ";
            case "09" -> "Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng";
            case "10" -> "Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần";
            case "11" -> "Đã hết hạn chờ thanh toán. Vui lòng thực hiện lại";
            case "12" -> "Thẻ/Tài khoản của bạn đang bị khóa";
            case "13" -> "Bạn đã nhập sai mật khẩu xác thực giao dịch (OTP)";
            case "24" -> "Bạn đã hủy giao dịch thanh toán trên cổng VNPay";
            case "51" -> "Tài khoản không đủ số dư để thực hiện giao dịch";
            case "65" -> "Tài khoản đã vượt quá hạn mức giao dịch trong ngày";
            case "75" -> "Ngân hàng thanh toán đang bảo trì";
            case "79" -> "Nhập sai mật khẩu thanh toán quá số lần quy định";
            default -> "Giao dịch không thành công (Mã lỗi VNPay: " + responseCode + ")";
        };
    }

    private static String removeTrailingAmpersand(StringBuilder sb) {
        if (sb.length() > 0 && sb.charAt(sb.length() - 1) == '&') {
            return sb.substring(0, sb.length() - 1);
        }
        return sb.toString();
    }
}
