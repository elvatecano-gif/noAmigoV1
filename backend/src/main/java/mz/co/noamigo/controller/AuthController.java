package mz.co.noamigo.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import mz.co.noamigo.domain.entity.CustomerProfile;
import mz.co.noamigo.domain.entity.Role;
import mz.co.noamigo.domain.entity.User;
import mz.co.noamigo.domain.enums.RoleName;
import mz.co.noamigo.repository.RoleRepository;
import mz.co.noamigo.repository.UserRepository;
import mz.co.noamigo.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public record RegisterRequest(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            String phone,
            @NotBlank String password
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    @PostMapping("/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest req) {
        if (userRepository.existsByEmail(req.email())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Este email já está registado."));
        }

        Role clientRole = roleRepository.findByName(RoleName.ROLE_CLIENTE)
                .orElseThrow();

        User user = new User();
        user.setFullName(req.fullName());
        user.setEmail(req.email().toLowerCase());
        user.setPhone(req.phone());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRoles(Set.of(clientRole));
        userRepository.save(user);

        List<String> roles = List.of(RoleName.ROLE_CLIENTE.name());
        String token = jwtService.generateToken(user.getEmail(), roles);

        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "token", token,
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "roles", roles
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest req) {
        var userOpt = userRepository.findByEmail(req.email().toLowerCase());
        if (userOpt.isEmpty() || !passwordEncoder.matches(req.password(), userOpt.get().getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Credenciais inválidas."));
        }

        User user = userOpt.get();
        List<String> roles = user.getRoles().stream()
                .map(r -> r.getName().name())
                .toList();
        String token = jwtService.generateToken(user.getEmail(), roles);

        return ResponseEntity.ok(Map.of(
                "token", token,
                "fullName", user.getFullName(),
                "email", user.getEmail(),
                "roles", roles
        ));
    }
}
