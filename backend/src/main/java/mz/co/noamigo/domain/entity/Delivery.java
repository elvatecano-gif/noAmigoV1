package mz.co.noamigo.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import mz.co.noamigo.domain.enums.DeliveryStatus;
import mz.co.noamigo.domain.enums.DeliveryType;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "deliveries")
public class Delivery extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "partner_id")
    private DeliveryPartner partner;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private DeliveryType type = DeliveryType.PROPRIA;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private DeliveryStatus status = DeliveryStatus.PENDENTE;

    @Column(precision = 12, scale = 2)
    private BigDecimal transportCostMzn = BigDecimal.ZERO;

    @Column(length = 120)
    private String courierName;

    @Column(length = 30)
    private String courierPhone;

    private Instant deliveredAt;
}
