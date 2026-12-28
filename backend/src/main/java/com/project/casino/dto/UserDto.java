package com.project.casino.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

public class UserDto {
    private Long userId;

    @JsonIgnore
    private long credentialVersion;

    @JsonIgnore
    public long getCredentialVersion() { return credentialVersion; }

    public void setCredentialVersion(long credentialVersion) {
        this.credentialVersion = credentialVersion;
    }
    private String email;
    private String loginName;
    private LocalDate birthDate;
    private Boolean adultVerified;
    private LocalDateTime adultVerifiedAt;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    @JsonIgnore
    private String passwordHash;

    private String nickname;
    private String role;
    private Long chipBalance;
    private Long totalWagered;
    private Long totalProfit;
    private Integer vipTierLevel;
    private String vipTierCode;
    private String vipTierName;
    private String badgeColor;
    private String status;
    private java.sql.Timestamp createdAt;

    public java.sql.Timestamp getCreatedAt() { return createdAt; }
    public void setCreatedAt(java.sql.Timestamp createdAt) { this.createdAt = createdAt; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getLoginName() { return loginName; }
    public void setLoginName(String loginName) { this.loginName = loginName; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getNickname() { return nickname; }
    public void setNickname(String nickname) { this.nickname = nickname; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public Long getChipBalance() { return chipBalance; }
    public void setChipBalance(Long chipBalance) { this.chipBalance = chipBalance; }

    public Long getTotalWagered() { return totalWagered; }
    public void setTotalWagered(Long totalWagered) { this.totalWagered = totalWagered; }

    public Long getTotalProfit() { return totalProfit; }
    public void setTotalProfit(Long totalProfit) { this.totalProfit = totalProfit; }

    public Integer getVipTierLevel() { return vipTierLevel; }
    public void setVipTierLevel(Integer vipTierLevel) { this.vipTierLevel = vipTierLevel; }

    public String getVipTierCode() { return vipTierCode; }
    public void setVipTierCode(String vipTierCode) { this.vipTierCode = vipTierCode; }

    public String getVipTierName() { return vipTierName; }
    public void setVipTierName(String vipTierName) { this.vipTierName = vipTierName; }

    public String getBadgeColor() { return badgeColor; }
    public void setBadgeColor(String badgeColor) { this.badgeColor = badgeColor; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    
    public LocalDate getBirthDate() { return birthDate; }
    public void setBirthDate(LocalDate birthDate) { this.birthDate = birthDate; }

    public Boolean getAdultVerified() { return adultVerified; }
    public void setAdultVerified(Boolean adultVerified) { this.adultVerified = adultVerified; }

    public LocalDateTime getAdultVerifiedAt() { return adultVerifiedAt; }
    public void setAdultVerifiedAt(LocalDateTime adultVerifiedAt) { this.adultVerifiedAt = adultVerifiedAt; }

    public String getChipBalanceText() { return chipBalance == null ? null : chipBalance.toString(); }
    public String getTotalWageredText() { return totalWagered == null ? null : totalWagered.toString(); }
    public String getTotalProfitText() { return totalProfit == null ? null : totalProfit.toString(); }
}