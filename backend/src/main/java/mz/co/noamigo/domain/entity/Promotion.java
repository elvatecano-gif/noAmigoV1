package mz.co.noamigo.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "promotions")
public class Promotion extends BaseEntity {

    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(length = 200)
    private String description;

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal discountPercent;

    @Column(precision = 12, scale = 2)
    private BigDecimal minOrderMzn = BigDecimal.ZERO;

    private Instant validFrom;

    private Instant validUntil;

    @Column(nullable = false)
    private boolean active = true;
}
