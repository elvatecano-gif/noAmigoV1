package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.Promotion;
import mz.co.noamigo.repository.PromotionRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/promotions")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminPromotionController {

    private final PromotionRepository promotionRepository;

    public record AdminPromotionDto(
            UUID id,
            String code,
            String description,
            BigDecimal discountPercent,
            BigDecimal minOrderMzn,
            Instant validFrom,
            Instant validUntil,
            boolean active
    ) {
        static AdminPromotionDto from(Promotion p) {
            return new AdminPromotionDto(
                    p.getId(),
                    p.getCode(),
                    p.getDescription(),
                    p.getDiscountPercent(),
                    p.getMinOrderMzn(),
                    p.getValidFrom(),
                    p.getValidUntil(),
                    p.isActive()
            );
        }
    }

    public record CreatePromotionRequest(
            @NotBlank String code,
            String description,
            @NotNull @DecimalMin("1.00") @DecimalMax("90.00") BigDecimal discountPercent,
            @DecimalMin("0.00") BigDecimal minOrderMzn,
            Instant validUntil
    ) {}

    public record UpdatePromotionRequest(
            String description,
            @DecimalMin("1.00") @DecimalMax("90.00") BigDecimal discountPercent,
            @DecimalMin("0.00") BigDecimal minOrderMzn,
            Instant validUntil,
            Boolean active
    ) {}

    @GetMapping
    public List<AdminPromotionDto> listAll() {
        return promotionRepository.findAll(Sort.by(Sort.Direction.ASC, "code")).stream()
                .map(AdminPromotionDto::from)
                .toList();
    }

    @PostMapping
    public ResponseEntity<?> create(@Valid @RequestBody CreatePromotionRequest req) {
        String code = req.code().trim().toUpperCase();
        if (promotionRepository.findByCodeIgnoreCase(code).isPresent()) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Já existe um código promocional com este código."));
        }
        Promotion promo = new Promotion();
        promo.setCode(code);
        promo.setDescription(req.description() != null ? req.description().trim() : null);
        promo.setDiscountPercent(req.discountPercent());
        promo.setMinOrderMzn(req.minOrderMzn() != null ? req.minOrderMzn() : BigDecimal.ZERO);
        promo.setValidFrom(Instant.now());
        promo.setValidUntil(req.validUntil());
        promo.setActive(true);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(AdminPromotionDto.from(promotionRepository.save(promo)));
    }

    @PatchMapping("/{promotionId}")
    public ResponseEntity<?> update(
            @PathVariable UUID promotionId,
            @Valid @RequestBody UpdatePromotionRequest req
    ) {
        Promotion promo = promotionRepository.findById(promotionId).orElse(null);
        if (promo == null) {
            return ResponseEntity.notFound().build();
        }
        if (req.description() != null) {
            promo.setDescription(req.description().trim());
        }
        if (req.discountPercent() != null) {
            promo.setDiscountPercent(req.discountPercent());
        }
        if (req.minOrderMzn() != null) {
            promo.setMinOrderMzn(req.minOrderMzn());
        }
        if (req.validUntil() != null) {
            promo.setValidUntil(req.validUntil());
        }
        if (req.active() != null) {
            promo.setActive(req.active());
        }
        return ResponseEntity.ok(AdminPromotionDto.from(promotionRepository.save(promo)));
    }
}
