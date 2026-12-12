package com.phongtro.controller;

import com.phongtro.dto.KhuNhaDTO;
import com.phongtro.dto.PhongResponse;
import com.phongtro.enums.TrangThaiPhong;
import com.phongtro.service.KhuNhaService;
import com.phongtro.service.PhongService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * Public API cho khách chưa đăng nhập xem danh sách phòng, hình ảnh và nội thất từng phòng.
 */
@RestController
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class PublicPhongController {

    private static final Path ROOM_UPLOAD_DIR = Paths.get("uploads", "rooms").toAbsolutePath().normalize();

    private final PhongService phongService;
    private final KhuNhaService khuNhaService;

    @GetMapping("/api/public/phong")
    public ResponseEntity<List<PhongResponse>> getPublicRooms(
            @RequestParam(required = false) Long khuNhaId,
            @RequestParam(required = false) TrangThaiPhong trangThai) {
        return ResponseEntity.ok(phongService.getPublicRooms(khuNhaId, trangThai));
    }

    @GetMapping("/api/public/khu-nha")
    public ResponseEntity<List<KhuNhaDTO>> getPublicKhuNha() {
        return ResponseEntity.ok(khuNhaService.getAll());
    }

    @GetMapping("/api/uploads/rooms/{filename:.+}")
    public ResponseEntity<Resource> serveRoomImage(@PathVariable String filename) {
        // Chống path traversal
        if (filename == null || filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return ResponseEntity.badRequest().build();
        }
        try {
            Path filePath = ROOM_UPLOAD_DIR.resolve(filename).normalize();
            if (!filePath.startsWith(ROOM_UPLOAD_DIR) || !Files.exists(filePath)) {
                return ResponseEntity.notFound().build();
            }
            Resource resource = new UrlResource(filePath.toUri());
            String contentType = Files.probeContentType(filePath);
            if (contentType == null) {
                contentType = MediaType.IMAGE_JPEG_VALUE;
            }
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                    .body(resource);
        } catch (MalformedURLException e) {
            return ResponseEntity.badRequest().build();
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}
