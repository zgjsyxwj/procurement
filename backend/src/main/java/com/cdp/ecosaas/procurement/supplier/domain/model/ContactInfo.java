package com.cdp.ecosaas.procurement.supplier.domain.model;

import java.util.regex.Pattern;

/**
 * 联系方式值对象：手机号 + 邮箱格式校验（创建与改号共用）〔FR-013〕。
 */
public record ContactInfo(String phone, String email) {

    private static final Pattern PHONE_PATTERN = Pattern.compile("^1[3-9]\\d{9}$");
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    public static ContactInfo of(String phone, String email) {
        if (phone == null || !PHONE_PATTERN.matcher(phone).matches()) {
            throw new IllegalArgumentException("手机号格式非法: " + phone);
        }
        if (email == null || !EMAIL_PATTERN.matcher(email).matches()) {
            throw new IllegalArgumentException("邮箱格式非法: " + email);
        }
        return new ContactInfo(phone, email);
    }
}
