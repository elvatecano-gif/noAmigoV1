package mz.co.noamigo.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "supplier_products", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"supplier_id", "product_id"})
})
public class SupplierProduct extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "supplier_id", nullable = false)
    private Supplier supplier;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal costPriceMzn;

    @Column(nullable = false)
    private boolean available = true;

    @Column(nullable = false)
    private Integer leadTimeDays = 2;

    @Column(length = 80)
    private String supplierSku;
}
