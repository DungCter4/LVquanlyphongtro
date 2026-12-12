package com.phongtro.service.impl;

import com.phongtro.service.EmailService;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${app.mail.from-name:Hệ Thống Quản Lý Phòng Trọ}")
    private String fromName;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Override
    @Async
    public void sendHtmlEmailAsync(List<String> toEmails, String subject, String htmlContent) {
        if (toEmails == null || toEmails.isEmpty()) {
            return;
        }

        Set<String> validRecipients = new LinkedHashSet<>();
        for (String email : toEmails) {
            if (email != null) {
                String cleaned = email.trim();
                if (!cleaned.isEmpty() && cleaned.contains("@")) {
                    validRecipients.add(cleaned.toLowerCase());
                }
            }
        }

        if (validRecipients.isEmpty()) {
            log.debug("[EMAIL-SKIP] Không có địa chỉ email hợp lệ để gửi thông báo '{}'.", subject);
            return;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (!mailEnabled || mailUsername == null || mailUsername.isBlank()
                || mailPassword == null || mailPassword.isBlank() || mailSender == null) {
            log.info("[EMAIL-SKIP] Chưa bật Gmail SMTP (app.mail.enabled={}). Bỏ qua gửi email '{}' tới {}.",
                    mailEnabled, subject, validRecipients);
            return;
        }

        for (String recipient : validRecipients) {
            try {
                MimeMessage message = mailSender.createMimeMessage();
                MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
                helper.setFrom(new InternetAddress(mailUsername.trim(), fromName, "UTF-8"));
                helper.setTo(recipient);
                helper.setSubject(subject);
                helper.setText(htmlContent, true);
                mailSender.send(message);
                log.info("[EMAIL-SENT] Đã gửi email '{}' tới {}", subject, recipient);
            } catch (Exception ex) {
                log.error("[EMAIL-ERROR] Lỗi gửi email '{}' tới {}: {}", subject, recipient, ex.getMessage());
            }
        }
    }
}
