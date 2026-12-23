package com.project.casino.mapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.apache.ibatis.annotations.Param;

import com.project.casino.dto.UserDto;
import com.project.casino.dto.VipTierDto;

public interface UserMapper {
    int insertUser(UserDto user);
    UserDto findByEmail(String email);
    UserDto findByLoginName(@Param("loginName") String loginName);
    UserDto findById(Long userId);
    int countByEmail(String email);
    int countByNickname(String nickname);
    int countByLoginName(@Param("loginName") String loginName);
    int updateLastLogin(Long userId);

    int updateAdultVerification(@Param("userId") Long userId,
                                @Param("birthDate") LocalDate birthDate,
                                @Param("adultVerified") Boolean adultVerified,
                                @Param("adultVerifiedAt") LocalDateTime adultVerifiedAt);

    int updateUserStats(@Param("userId") Long userId,
                        @Param("wageredDelta") Long wageredDelta,
                        @Param("profitDelta") Long profitDelta);

    int updateVipTierLevel(@Param("userId") Long userId,
                           @Param("vipTierLevel") Integer vipTierLevel);

    List<VipTierDto> findAllVipTiers();

    VipTierDto findVipTierByLevel(@Param("tierLevel") Integer tierLevel);

    Integer findEligibleVipTierLevel(@Param("totalWagered") Long totalWagered);
}