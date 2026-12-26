package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Category;
import mz.co.noamigo.domain.entity.Product;
import mz.co.noamigo.domain.entity.ProductImage;
import mz.co.noamigo.repository.CategoryRepository;
import mz.co.noamigo.repository.ProductRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/products")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminProductController {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public record AdminProductDto(
            UUID id,
            String name,
            String slug,
            String sku,
            String description,
            BigDecimal priceMzn,
            BigDecimal compareAtPriceMzn,
            UUID categoryId,
            String categoryName,
            String imageUrl,
            boolean active,
            boolean featured,
            Integer estimatedDeliveryDays
    ) {
        static AdminProductDto from(Product p) {
            String img = p.getImages().isEmpty() ? "" : p.getImages().get(0).getUrl();
            return new AdminProductDto(
                    p.getId(),
                    p.getName(),
                    p.getSlug(),
                    p.getSku(),
                    p.getDescription(),
                    p.getPriceMzn(),
                    p.getCompareAtPriceMzn(),
                    p.getCategory().getId(),
                    p.getCategory().getName(),
                    img,
                    p.isActive(),
                    p.isFeatured(),
                    p.getEstimatedDeliveryDays()
            );
        }
    }

    public record CreateProductRequest(
            @NotBlank String name,
            @NotBlank String sku,
            String description,
            @NotNull @DecimalMin("1.00") BigDecimal priceMzn,
            BigDecimal compareAtPriceMzn,
            @NotNull UUID categoryId,
            String imageUrl,
            boolean featured,
            @Min(1) Integer estimatedDeliveryDays
    ) {}

    public record UpdateProductRequest(
            String name,
            String description,
            BigDecimal priceMzn,
            BigDecimal compareAtPriceMzn,
            UUID categoryId,
            String imageUrl,
            Integer estimatedDeliveryDays,
            Boolean active,
            Boolean featured
    ) {}

    @GetMapping
    @Transactional(readOnly = true)
    public List<AdminProductDto> listAll() {
        return productRepository.findAll().stream()
                .map(AdminProductDto::from)
                .toList();
    }

    @PostMapping
    @Transactional
    public ResponseEntity<?> create(@Valid @RequestBody CreateProductRequest req) {
        String sku = req.sku().trim().toUpperCase();
        if (productRepository.findBySku(sku).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Já existe um produto com este SKU."));
        }
        Category category = categoryRepository.findById(req.categoryId()).orElse(null);
        if (category == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Categoria inválida."));
        }

        String baseSlug = req.name().trim().toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
        String slug = productRepository.findBySlug(baseSlug).isPresent()
                ? baseSlug + "-" + sku.toLowerCase()
                : baseSlug;

        Product product = new Product();
        product.setName(req.name().trim());
        product.setSlug(slug);
        product.setSku(sku);
        product.setDescription(req.description());
        product.setPriceMzn(req.priceMzn());
        product.setCompareAtPriceMzn(req.compareAtPriceMzn());
        product.setCategory(category);
        product.setActive(true);
        product.setFeatured(req.featured());
        product.setEstimatedDeliveryDays(req.estimatedDeliveryDays() != null ? req.estimatedDeliveryDays() : 2);
        product.setRatingAverage(new BigDecimal("5.00"));
        product.setReviewCount(0);

        if (req.imageUrl() != null && !req.imageUrl().isBlank()) {
            ProductImage image = new ProductImage();
            image.setProduct(product);
            image.setUrl(req.imageUrl().trim());
            image.setAltText(product.getName());
            image.setDisplayOrder(0);
            image.setPrimary(true);
            product.getImages().add(image);
        }

        Product saved = productRepository.save(product);
        return ResponseEntity.status(HttpStatus.CREATED).body(AdminProductDto.from(saved));
    }

    @PatchMapping("/{productId}")
    @Transactional
    public ResponseEntity<?> update(
            @PathVariable UUID productId,
            @RequestBody UpdateProductRequest req
    ) {
        Product product = productRepository.findById(productId).orElse(null);
        if (product == null) {
            return ResponseEntity.notFound().build();
        }
        if (req.name() != null && !req.name().isBlank()) {
            product.setName(req.name().trim());
        }
        if (req.description() != null) {
            product.setDescription(req.description().trim());
        }
        if (req.priceMzn() != null) {
            product.setPriceMzn(req.priceMzn());
        }
        if (req.compareAtPriceMzn() != null) {
            product.setCompareAtPriceMzn(
                    req.compareAtPriceMzn().compareTo(BigDecimal.ZERO) > 0
                            ? req.compareAtPriceMzn()
                            : null
            );
        }
        if (req.categoryId() != null) {
            Category category = categoryRepository.findById(req.categoryId()).orElse(null);
            if (category == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Categoria inválida."));
            }
            product.setCategory(category);
        }
        if (req.imageUrl() != null && !req.imageUrl().isBlank()) {
            String cleanUrl = req.imageUrl().trim();
            if (product.getImages().isEmpty()) {
                ProductImage image = new ProductImage();
                image.setProduct(product);
                image.setUrl(cleanUrl);
                image.setAltText(product.getName());
                image.setDisplayOrder(0);
                image.setPrimary(true);
                product.getImages().add(image);
            } else {
                product.getImages().get(0).setUrl(cleanUrl);
            }
        }
        if (req.estimatedDeliveryDays() != null && req.estimatedDeliveryDays() >= 1) {
            product.setEstimatedDeliveryDays(req.estimatedDeliveryDays());
        }
        if (req.active() != null) {
            product.setActive(req.active());
        }
        if (req.featured() != null) {
            product.setFeatured(req.featured());
        }
        Product saved = productRepository.save(product);
        return ResponseEntity.ok(AdminProductDto.from(saved));
    }
}
