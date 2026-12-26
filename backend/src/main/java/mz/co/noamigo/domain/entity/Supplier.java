package mz.co.noamigo.domain.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "suppliers")
public class Supplier extends BaseEntity {

    @Column(nullable = false, length = 150)
    private String name;

    @Column(length = 120)
    private String contactName;

    @Column(length = 30)
    private String whatsapp;

    @Column(length = 150)
    private String email;

    @Column(nullable = false, length = 80)
    private String city = "Maputo";

    @Column(nullable = false)
    private Integer defaultLeadTimeDays = 2;

    @Column(nullable = false)
    private boolean active = true;
}
