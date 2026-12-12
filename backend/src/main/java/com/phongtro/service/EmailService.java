package com.phongtro.service;

import java.util.List;

public interface EmailService {
    void sendHtmlEmailAsync(List<String> toEmails, String subject, String htmlContent);
}
