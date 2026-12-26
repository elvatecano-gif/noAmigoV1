package mz.co.noamigo.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "addresses")
public class Address extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 80)
    private String label;

    @Column(nullable = false, length = 80)
    private String province = "Maputo";

    @Column(nullable = false, length = 80)
    private String city;

    @Column(nullable = false, length = 120)
    private String neighborhood;

    @Column(nullable = false, length = 255)
    private String streetDetails;

    @Column(length = 255)
    private String referencePoint;

    @Column(nullable = false)
    private boolean isDefault = false;
}
