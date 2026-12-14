package com.project.casino.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;

import org.mindrot.jbcrypt.BCrypt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.UserDto;
import com.project.casino.mapper.UserMapper;

@Service
public class AuthService {

    private static final int ADULT_AGE_LIMIT = 19;

    @Autowired
    private UserMapper userMapper;

    @Transactional
    public UserDto register(UserDto req) {
        validateRegisterInput(req);
        LocalDate verifiedBirthDate = requireAdultBirthDate(req.getBirthDate());

        String email = req.getEmail().trim();
        String nickname = req.getNickname().trim();

        if (userMapper.countByEmail(email) > 0) {
            throw new IllegalArgumentException("이미 사용 중인 이메일입니다.");
        }
        if (userMapper.countByNickname(nickname) > 0) {
            throw new IllegalArgumentException("이미 사용 중인 닉네임입니다.");
        }

        req.setEmail(email);
        req.setNickname(nickname);
        req.setBirthDate(verifiedBirthDate);
        req.setAdultVerified(Boolean.TRUE);
        req.setAdultVerifiedAt(LocalDateTime.now());
        req.setPasswordHash(BCrypt.hashpw(req.getPassword(), BCrypt.gensalt()));

        userMapper.insertUser(req);
        return userMapper.findById(req.getUserId());
    }

    @Transactional
    public UserDto login(String email, String rawPassword) {
        if (isBlank(email) || isBlank(rawPassword)) {
            throw new IllegalArgumentException("이메일과 비밀번호를 모두 입력해 주세요.");
        }

        UserDto user = userMapper.findByEmail(email.trim());
        if (user == null || !BCrypt.checkpw(rawPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("이메일 또는 비밀번호가 올바르지 않습니다.");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new IllegalArgumentException("이용이 제한되었거나 탈퇴한 계정입니다.");
        }
        if (!Boolean.TRUE.equals(user.getAdultVerified())) {
            throw new IllegalArgumentException("성인인증이 필요한 계정입니다. 성인인증을 먼저 완료해 주세요.");
        }

        userMapper.updateLastLogin(user.getUserId());
        return userMapper.findById(user.getUserId());
    }

    @Transactional
    public UserDto verifyAdultByCredentials(String email, String rawPassword, LocalDate birthDate) {
        if (isBlank(email) || isBlank(rawPassword)) {
            throw new IllegalArgumentException("이메일과 비밀번호를 모두 입력해 주세요.");
        }
        LocalDate verifiedBirthDate = requireAdultBirthDate(birthDate);

        UserDto user = userMapper.findByEmail(email.trim());
        if (user == null || !BCrypt.checkpw(rawPassword, user.getPasswordHash())) {
            throw new IllegalArgumentException("이메일 또는 비밀번호가 올바르지 않습니다.");
        }
        if (!"ACTIVE".equals(user.getStatus())) {
            throw new IllegalArgumentException("이용이 제한되었거나 탈퇴한 계정입니다.");
        }

        LocalDateTime now = LocalDateTime.now();
        userMapper.updateAdultVerification(user.getUserId(), verifiedBirthDate, Boolean.TRUE, now);
        userMapper.updateLastLogin(user.getUserId());
        return userMapper.findById(user.getUserId());
    }

    public UserDto getUserProfile(Long userId) {
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }
        return user;
    }

    private LocalDate requireAdultBirthDate(LocalDate birthDate) {
        if (birthDate == null) {
            throw new IllegalArgumentException("생년월일은 필수 입력 항목입니다.");
        }
        LocalDate today = LocalDate.now();
        if (birthDate.isAfter(today)) {
            throw new IllegalArgumentException("올바른 생년월일을 입력해 주세요.");
        }
        int age = Period.between(birthDate, today).getYears();
        if (age < ADULT_AGE_LIMIT) {
            throw new IllegalArgumentException("만 19세 이상만 이용할 수 있습니다.");
        }
        return birthDate;
    }

    private void validateRegisterInput(UserDto req) {
        if (req == null || isBlank(req.getEmail()) || isBlank(req.getPassword()) || isBlank(req.getNickname())) {
            throw new IllegalArgumentException("이메일, 비밀번호, 닉네임은 필수 입력 항목입니다.");
        }
        if (req.getPassword().length() < 6) {
            throw new IllegalArgumentException("비밀번호는 6자 이상이어야 합니다.");
        }
    }

    private boolean isBlank(String str) {
        return str == null || str.trim().isEmpty();
    }
}