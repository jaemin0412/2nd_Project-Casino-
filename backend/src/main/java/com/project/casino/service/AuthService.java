package com.project.casino.service;

import org.mindrot.jbcrypt.BCrypt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.project.casino.dto.UserDto;
import com.project.casino.mapper.UserMapper;

@Service
public class AuthService {

    @Autowired
    private UserMapper userMapper;

    @Transactional
    public UserDto register(UserDto req) {
        validateRegisterInput(req);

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

        userMapper.updateLastLogin(user.getUserId());
        return user;
    }

    public UserDto getUserProfile(Long userId) {
        UserDto user = userMapper.findById(userId);
        if (user == null) {
            throw new IllegalArgumentException("존재하지 않는 회원입니다.");
        }
        return user;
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