package mz.co.noamigo.repository;

import mz.co.noamigo.domain.entity.Role;
import mz.co.noamigo.domain.enums.RoleName;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface RoleRepository extends JpaRepository<Role, UUID> {
    Optional<Role> findByName(RoleName name);
}
