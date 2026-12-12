package com.phongtro.controller;

import com.phongtro.dto.ThongBaoResponse;
import com.phongtro.service.ThongBaoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/thong-bao")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ThongBaoController {

    private final ThongBaoService thongBaoService;

    @GetMapping("/cua-toi")
    public ResponseEntity<List<ThongBaoResponse>> getMyNotifications(Authentication authentication) {
        return ResponseEntity.ok(thongBaoService.getMyNotifications(authentication.getName()));
    }

    @GetMapping("/chua-doc/so-luong")
    public ResponseEntity<Map<String, Long>> countUnread(Authentication authentication) {
        long unread = thongBaoService.countUnread(authentication.getName());
        return ResponseEntity.ok(Map.of("unreadCount", unread));
    }

    @PatchMapping("/{id}/da-doc")
    public ResponseEntity<Void> markAsRead(
            @PathVariable Long id,
            Authentication authentication) {
        thongBaoService.markAsRead(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/da-doc-tat-ca")
    public ResponseEntity<Void> markAllAsRead(Authentication authentication) {
        thongBaoService.markAllAsRead(authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
