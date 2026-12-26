package mz.co.noamigo.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/uploads")
@PreAuthorize("hasRole('ADMIN')")
public class AdminUploadController {

    private static final Map<String, String> ALLOWED_CONTENT_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp",
            "image/gif", ".gif"
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");

    @Value("${noamigo.upload.dir:uploads}")
    private String uploadDir;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> uploadImage(@RequestParam("file") MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Seleccione um ficheiro de imagem."));
        }

        String contentType = file.getContentType();
        String ext = contentType != null ? ALLOWED_CONTENT_TYPES.get(contentType.toLowerCase()) : null;

        if (ext == null && file.getOriginalFilename() != null) {
            String lower = file.getOriginalFilename().toLowerCase();
            int dot = lower.lastIndexOf('.');
            if (dot >= 0) {
                String candidate = lower.substring(dot);
                if (ALLOWED_EXTENSIONS.contains(candidate)) {
                    ext = candidate;
                }
            }
        }

        if (ext == null) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Formato inválido. Use JPG, PNG, WebP ou GIF."));
        }

        Path dirPath = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(dirPath);

        String filename = UUID.randomUUID() + ext;
        Path target = dirPath.resolve(filename).normalize();
        Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);

        return ResponseEntity.ok(Map.of("url", "/uploads/" + filename));
    }
}
