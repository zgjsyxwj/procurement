package com.cdp.ecosaas.procurement.auth.application.service;

import com.cdp.ecosaas.procurement.auth.application.command.CreateSupplierAccountCommand;
import com.cdp.ecosaas.procurement.auth.application.command.InitialPasswordResult;
import com.cdp.ecosaas.procurement.auth.application.command.SupplierAccountResult;
import com.cdp.ecosaas.procurement.auth.domain.model.SupplierUser;
import com.cdp.ecosaas.procurement.auth.domain.model.UserStatus;
import com.cdp.ecosaas.procurement.auth.domain.port.PasswordEncoderPort;
import com.cdp.ecosaas.procurement.auth.domain.repository.SupplierUserRepository;
import com.cdp.ecosaas.procurement.auth.domain.service.PasswordDomainService;
import com.cdp.ecosaas.procurement.auth.shared.exception.AuthErrorCode;
import com.cdp.ecosaas.procurement.shared.exception.BusinessException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 供应商账号对内协作服务（auth service 风格，供 supplier 模块注入调用）〔Q19/Q32〕。
 * <p>
 * 提供：开账号、重置初始密码、改手机号凭据、按用户定位企业。安全敏感，人工 review。
 */
@Service
@RequiredArgsConstructor
public class SupplierAccountService {

    private final SupplierUserRepository supplierUserRepository;
    private final PasswordDomainService passwordDomainService;
    private final PasswordEncoderPort passwordEncoder;

    /**
     * 创建供应商登录账号：校验手机号/邮箱全局唯一 → 生成随机初始密码 → 哈希存储 → 返回明文（仅当次链路）〔FR-003〕。
     */
    @Transactional
    public SupplierAccountResult createSupplierAccount(CreateSupplierAccountCommand cmd) {
        supplierUserRepository.findByPhone(cmd.phone()).ifPresent(existing -> {
            throw new BusinessException(
                    AuthErrorCode.PHONE_ALREADY_USED.getCode(),
                    AuthErrorCode.PHONE_ALREADY_USED.getMessage(),
                    "手机号已被使用");
        });
        supplierUserRepository.findByEmail(cmd.email()).ifPresent(existing -> {
            throw new BusinessException(
                    AuthErrorCode.EMAIL_ALREADY_USED.getCode(),
                    AuthErrorCode.EMAIL_ALREADY_USED.getMessage(),
                    "邮箱已被使用");
        });

        String randomPassword = passwordDomainService.generateRandomPassword();
        String passwordHash = passwordDomainService.hashPassword(randomPassword, passwordEncoder);

        SupplierUser newUser = SupplierUser.builder()
                .name(cmd.name())
                .phone(cmd.phone())
                .email(cmd.email())
                .passwordHash(passwordHash)
                .supplierId(cmd.supplierId())
                .status(UserStatus.ACTIVE)
                .isFirstLogin(true)
                .failedAttempts(0)
                .build();

        SupplierUser saved = supplierUserRepository.save(newUser);
        return new SupplierAccountResult(saved.getId(), randomPassword);
    }

    /**
     * 重置供应商账号初始密码（前置 isFirstLogin=true，否则拒绝）〔Q20〕。
     * <p>
     * 每次发送/重发邀请都重新生成随机初始密码，旧邮件密码作废；明文仅当次链路返回。
     */
    @Transactional
    public InitialPasswordResult resetInitialPassword(Long supplierId) {
        SupplierUser user = supplierUserRepository.findBySupplierId(supplierId)
                .orElseThrow(() -> new BusinessException(
                        AuthErrorCode.USER_NOT_FOUND.getCode(),
                        AuthErrorCode.USER_NOT_FOUND.getMessage(),
                        "供应商账号不存在"));
        if (!user.isFirstLogin()) {
            throw new IllegalStateException("账号已完成首次登录，不可重置初始密码");
        }

        String randomPassword = passwordDomainService.generateRandomPassword();
        String passwordHash = passwordDomainService.hashPassword(randomPassword, passwordEncoder);
        user.resetPassword(passwordHash, true);

        SupplierUser saved = supplierUserRepository.save(user);
        return new InitialPasswordResult(saved.getId(), randomPassword);
    }

    /**
     * 变更供应商登录手机号凭据：新手机号须通过全局唯一性校验，冲突则拒绝〔FR-014/FR-044〕。
     */
    @Transactional
    public void changeSupplierPhone(Long supplierId, String newPhone) {
        SupplierUser user = supplierUserRepository.findBySupplierId(supplierId)
                .orElseThrow(() -> new BusinessException(
                        AuthErrorCode.USER_NOT_FOUND.getCode(),
                        AuthErrorCode.USER_NOT_FOUND.getMessage(),
                        "供应商账号不存在"));

        supplierUserRepository.findByPhone(newPhone)
                .filter(other -> !other.getId().equals(user.getId()))
                .ifPresent(other -> {
                    throw new BusinessException(
                            AuthErrorCode.PHONE_ALREADY_USED.getCode(),
                            AuthErrorCode.PHONE_ALREADY_USED.getMessage(),
                            "手机号已被使用");
                });

        user.changePhone(newPhone);
        supplierUserRepository.save(user);
    }

    /**
     * 按供应商用户ID定位其所属企业ID（供供应商端定位本企业）。
     */
    public Long getSupplierIdByUserId(Long userId) {
        return supplierUserRepository.findById(userId)
                .map(SupplierUser::getSupplierId)
                .orElseThrow(() -> new BusinessException(
                        AuthErrorCode.USER_NOT_FOUND.getCode(),
                        AuthErrorCode.USER_NOT_FOUND.getMessage(),
                        "供应商账号不存在"));
    }
}
