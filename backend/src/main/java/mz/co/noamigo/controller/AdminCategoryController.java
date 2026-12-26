package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Category;
import mz.co.noamigo.repository.CategoryRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/categories")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminCategoryController {

    private final CategoryRepository categoryRepository;

    public record AdminCategoryDto(
            UUID id,
            String name,
            String slug,
            String description,
            String iconName,
            Integer displayOrder,
            boolean active
    ) {
        static AdminCategoryDto from(Category c) {
            return new AdminCategoryDto(
                    c.getId(),
                    c.getName(),
                    c.getSlug(),
                    c.getDescription(),
                    c.getIconName(),
                    c.getDisplayOrder(),
                    c.isActive()
            );
        }
    }

    public record CreateCategoryRequest(
            @NotBlank String name,
            String description,
            String iconName,
            Integer displayOrder
    ) {}

    public record UpdateCategoryRequest(
            String name,
            String description,
            String iconName,
            Integer displayOrder,
            Boolean active
    ) {}

    @GetMapping
    public List<AdminCategoryDto> listAll() {
        return categoryRepository.findAll(Sort.by(Sort.Direction.ASC, "displayOrder")).stream()
                .map(AdminCategoryDto::from)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody CreateCategoryRequest req) {
        String baseSlug = req.name().trim().toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        if (categoryRepository.findBySlug(baseSlug).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Já existe uma categoria com este nome/slug."));
        }
        Category category = new Category();
        category.setName(req.name().trim());
        category.setSlug(baseSlug);
        category.setDescription(req.description() != null ? req.description().trim() : null);
        category.setIconName(req.iconName() != null && !req.iconName().isBlank() ? req.iconName().trim() : "Smartphone");
        category.setDisplayOrder(req.displayOrder() != null ? req.displayOrder() : 0);
        category.setActive(true);
        return ResponseEntity.status(HttpStatus.CREATED).body(AdminCategoryDto.from(categoryRepository.save(category)));
    }

    @PatchMapping("/{categoryId}")
    public ResponseEntity<?> update(
            @PathVariable UUID categoryId,
            @RequestBody UpdateCategoryRequest req
    ) {
        Category category = categoryRepository.findById(categoryId).orElse(null);
        if (category == null) {
            return ResponseEntity.notFound().build();
        }
        if (req.name() != null && !req.name().isBlank()) {
            category.setName(req.name().trim());
        }
        if (req.description() != null) {
            category.setDescription(req.description().trim());
        }
        if (req.iconName() != null && !req.iconName().isBlank()) {
            category.setIconName(req.iconName().trim());
        }
        if (req.displayOrder() != null) {
            category.setDisplayOrder(req.displayOrder());
        }
        if (req.active() != null) {
            category.setActive(req.active());
        }
        return ResponseEntity.ok(AdminCategoryDto.from(categoryRepository.save(category)));
    }
}
