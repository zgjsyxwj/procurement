package com.cdp.ecosaas.procurement.supplier.infrastructure.mail;

import com.cdp.ecosaas.procurement.supplier.domain.port.SupplierEmailPort;
import com.cdp.ecosaas.procurement.supplier.domain.port.SupplierMailException;
import com.cdp.ecosaas.procurement.supplier.infrastructure.config.SupplierMailProperties;
import com.cdp.ecosaas.procurement.supplier.infrastructure.config.SupplierPortalProperties;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * {@link SupplierEmailPort} 的 SMTP 实现：复用全局 {@link JavaMailSender}（auth 既有 SMTP 通道，凭据走
 * {@code spring.mail.*} Secret），发送中文 HTML 邮件。
 * <p>
 * {@code supplier.mail.enabled=false} 时仅记录日志；投递失败抛 {@link SupplierMailException}（保留异常链），
 * 由 dispatch 用例回写 FAILED〔Q25/Q36，人工 review〕。
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SmtpEmailAdapter implements SupplierEmailPort {

    private static final String SUBJECT_INVITATION = "【CDP 采购平台】供应商入驻邀请";

    private final JavaMailSender javaMailSender;
    private final SupplierMailProperties mailProps;
    private final SupplierPortalProperties portalProps;

    @Override
    public void sendInvitation(String email, String name, String phone, String initialPassword) {
        send(email, SUBJECT_INVITATION, buildInvitationBody(name, phone, initialPassword), "supplier-invitation");
    }

    private void send(String toEmail, String subject, String htmlBody, String templateKey) {
        if (!mailProps.enabled()) {
            log.info("供应商邮件发送已禁用 (supplier.mail.enabled=false)，跳过 - 模板: {}, 收件人: {}", templateKey, toEmail);
            return;
        }
        try {
            MimeMessage message = javaMailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(mailProps.from());
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);
            javaMailSender.send(message);
            log.info("供应商邮件发送成功 - 模板: {}, 收件人: {}", templateKey, toEmail);
        } catch (MessagingException | MailException e) {
            throw new SupplierMailException("供应商邮件发送失败: " + templateKey + " -> " + toEmail, e);
        }
    }

    private String buildInvitationBody(String name, String phone, String initialPassword) {
        return "<p>" + escape(name) + " 您好：</p>"
                + "<p>诚邀贵公司入驻 CDP 采购平台，请使用以下信息登录并完善企业资料：</p>"
                + "<p>登录地址：<a href='" + escape(portalProps.loginUrl()) + "'>" + escape(portalProps.loginUrl()) + "</a></p>"
                + "<p>登录手机号：" + escape(phone) + "</p>"
                + "<p>初始密码：<span style='font-size:18px;font-weight:bold;'>" + escape(initialPassword) + "</span></p>"
                + "<p>为保障账号安全，请登录后立即修改初始密码。</p>"
                + "<p style='color:#c00;'>※ 如收到多封邀请邮件，请以<strong>最新一封</strong>的初始密码为准。</p>"
                + "<hr/><p style='color:#888;font-size:12px;'>本邮件由系统自动发送，请勿回复。</p>";
    }

    private String escape(String input) {
        if (input == null) {
            return "";
        }
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
